// reservations.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Job } from 'bullmq';
import { Reserva } from '../entities/reserva.entity';
import { DataSource, Repository } from 'typeorm';
import { Evento } from '../../evento/entities/evento.entity';
import { Resend } from 'resend';
import { EmailService } from '../email/email.service';
import { RedisService } from '../../redis/redis.service';
import {
  ProcessCancellationJobData,
  ProcessReservationJobData,
  ReservationJobData,
} from '../interfaces/reserva-job.interface';

@Processor('reservations')
export class ReservationsProcessor extends WorkerHost {
  constructor(
    @InjectRepository(Reserva)
    private reservationRepository: Repository<Reserva>,
    @InjectRepository(Evento)
    private eventoRepository: Repository<Evento>,
    private emailService: EmailService,
    private readonly redisService: RedisService,
    private readonly dataSource: DataSource,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {
    super();
  }

  async process(
    job: Job<ReservationJobData>,
  ): Promise<{ success: boolean } | undefined> {
    switch (job.name) {
      case 'process-reservation':
        return await this.handleReservation(
          job as Job<ProcessReservationJobData>,
        );
      case 'process-cancellation':
        return await this.handleCancellation(
          job as Job<ProcessCancellationJobData>,
        );
    }
  }

  private async handleReservation(
    job: Job<ProcessReservationJobData>,
  ): Promise<{ success: boolean }> {
    const { reservationId, eventId, seatsCount } = job.data;

    // 1. Buscamos la información fresca de la reserva con sus relaciones
    const reservation = await this.reservationRepository.findOne({
      where: { id: reservationId },
      relations: ['user', 'event'],
    });

    if (!reservation) {
      throw new Error(`Reserva con ID ${reservationId} no encontrada`);
    }

    try {
      // Ya CONFIRMED: un reintento llega acá si el intento anterior commiteó
      // la transacción de cupos pero falló al enviar el correo. El
      // decremento ya ocurrió (la marca es el propio CONFIRMED adentro de la
      // transacción), así que solo reenviamos el correo, sin volver a
      // descontar. El correo es at-least-once: podría llegar duplicado si el
      // envío anterior sí salió pero el job murió antes del ack.
      if (reservation.status === 'CONFIRMED') {
        await job.updateProgress(66);
        await this.emailService.sendReservationConfirmation(
          reservation.user.email,
          reservation.event.title,
          seatsCount,
        );
        return { success: true };
      }

      // Estados terminales: nada que procesar ni que devolver.
      if (
        reservation.status === 'FAILED' ||
        reservation.status === 'CANCELLED'
      ) {
        return { success: true };
      }

      // Reclamo condicional PENDING -> PROCESSING (mismo patrón que en
      // cancelación): solo el intento que gana la transición sigue. Si otro
      // intento concurrente la reclamó primero, este sale sin hacer nada.
      if (reservation.status === 'PENDING') {
        const claim = await this.reservationRepository.update(
          { id: reservationId, status: 'PENDING' },
          { status: 'PROCESSING' },
        );
        if (!claim.affected) {
          return { success: true };
        }
      }

      // Transacción única: pasar a CONFIRMED y descontar los cupos en
      // Postgres se confirman o se revierten juntos. PROCESSING garantiza
      // que el decremento todavía no se commiteó (si el intento muere acá,
      // la transacción se revierte entera y un reintento puede retomar).
      // El update condicional adentro protege contra un intento concurrente.
      await job.updateProgress(33);
      await this.dataSource.transaction(async (manager) => {
        const confirmed = await manager.update(
          Reserva,
          { id: reservationId, status: 'PROCESSING' },
          { status: 'CONFIRMED' },
        );
        if (!confirmed.affected) {
          throw new Error(
            `Reserva ${reservationId} ya no está PROCESSING, se aborta la transacción`,
          );
        }
        await manager.decrement(
          Evento,
          { id: eventId },
          'availableSeats',
          seatsCount,
        );
      });
      console.log(`Asientos reservados en Postgres`);
      // La DB ya descontó: el listado cacheado debe recargarse.
      await this.invalidarListadoEventos();

      // El correo va después del commit: si falla, el reintento entra por la
      // rama CONFIRMED de arriba y solo reenvía el correo.
      await job.updateProgress(66);
      await this.emailService.sendReservationConfirmation(
        reservation.user.email,
        reservation.event.title,
        seatsCount,
      );
      console.log(`Correo de confirmación enviado a ${reservation.user.email}`);

      await job.updateProgress(100);
      console.log(`Reserva ${reservationId} confirmada`);

      return { success: true };
    } catch (error) {
      console.error(`Error procesando la reserva ${reservationId}:`, error);

      // 🛡️ ROLLBACK: al agotar los reintentos, ver rollbackReservation.
      const isLastAttempt = job.attemptsMade >= (job.opts.attempts || 1) - 1;

      if (isLastAttempt) {
        await this.rollbackReservation(reservationId, eventId, seatsCount);
      }

      throw error; 
    }
  }

  /**
   * Rollback simétrico al camino feliz, una sola vez: marca FAILED con un
   * update condicional (si otro intento ya la marcó, affected = 0 y salimos)
   * y devuelve los cupos a Postgres solo si la transacción de confirmación
   * alcanzó a commitear (status CONFIRMED = cupos ya descontados). Los cupos
   * de Redis, descontados al crear la reserva, se devuelven siempre.
   */
  private async rollbackReservation(
    reservationId: string,
    eventId: string,
    seatsCount: number,
  ) {
    const reserva =
      await this.reservationRepository.findOneBy({ id: reservationId });
    if (
      !reserva ||
      reserva.status === 'FAILED' ||
      reserva.status === 'CANCELLED'
    ) {
      return;
    }

    const seatsDiscounted = reserva.status === 'CONFIRMED';

    const failed = await this.reservationRepository.update(
      { id: reservationId, status: reserva.status },
      { status: 'FAILED' },
    );
    if (!failed.affected) {
      return;
    }

    if (seatsDiscounted) {
      await this.eventoRepository.increment(
        { id: eventId },
        'availableSeats',
        seatsCount,
      );
    }
    await this.rollbackRedisSeats(eventId, seatsCount);
    await this.invalidarListadoEventos();
  }

  private async handleCancellation(
    job: Job<ProcessCancellationJobData>,
  ): Promise<{ success: boolean }> {
    const { reservationId, eventId, seatsCount, eventTitle } = job.data;

    const claim = await this.reservationRepository.update(
      { id: reservationId, status: 'CONFIRMED' },
      { status: 'CANCELLED' },
    );
    if (!claim.affected) {
      console.log(
        `Reserva ${reservationId} ya procesada (status != CONFIRMED), se omite la devolución de cupos`,
      );
      return { success: true };
    }

    await job.updateProgress(33);
    await this.cancelSeats(eventId, seatsCount);
    console.log(`Asientos cancelados`);
    // Los cupos volvieron a Postgres y Redis: recargar el listado.
    await this.invalidarListadoEventos();

    await job.updateProgress(66);
    await this.emailService.sendCancellationConfirmation(
      eventTitle,
      seatsCount,
    );
    console.log(`Correo de cancelación enviado a ${eventTitle}`);

    await job.updateProgress(100);
    console.log(`Reserva ${reservationId} cancelada`);

    return { success: true };
  }

  /** Mismo patrón que en EventoService.create/update/remove. */
  private async invalidarListadoEventos() {
    await this.cacheManager.del('event:all');
  }

  // 💡 Si el worker falla definitivamente, devolvemos el stock a Redis.
  // Solo si la key existe: si no existe, el próximo create la reinicializa
  // desde Postgres (ver cancelSeats).
  private async rollbackRedisSeats(eventId: string, seatsCount: number) {
    const key = `event:${eventId}`;
    if (await this.redisService.client.exists(key)) {
      // HINCRBY incrementa el valor en el Hash de Redis
      await this.redisService.client.hincrby(key, 'cuposDisponibles', seatsCount);
    }
  }

  private async cancelSeats(eventId: string, seatsCount: number) {

    await this.eventoRepository.increment(
      { id: eventId },
      'availableSeats',
      seatsCount,
    );

    
    const key = `event:${eventId}`;
    if (await this.redisService.client.exists(key)) {
      await this.redisService.client.hincrby(
        key,
        'cuposDisponibles',
        seatsCount,
      );
    }
  }
}
