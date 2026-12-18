// reservations.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Job } from 'bullmq';
import { Reserva } from '../entities/reserva.entity';
import { Repository } from 'typeorm';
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
      // 2. Restamos los cupos en Postgres de forma atómica en la BD
      await job.updateProgress(33);
      await this.reserveSeats(eventId, seatsCount);
      console.log(`Asientos reservados en Postgres`);

      // 3. Enviamos el correo con la información fresca
      await job.updateProgress(66);
      await this.emailService.sendReservationConfirmation(
        reservation.user.email,
        reservation.event.title,
        seatsCount,
      );
      console.log(`Correo de confirmación enviado a ${reservation.user.email}`);

      // 4. Cambiamos el estado a CONFIRMED
      await job.updateProgress(100);
      await this.reservationRepository.update(reservationId, {
        status: 'CONFIRMED',
      });
      console.log(`Reserva ${reservationId} confirmada`);

      return { success: true };
    } catch (error) {
      console.error(`Error procesando la reserva ${reservationId}:`, error);

      // 🛡️ ROLLBACK: Si el Job falla definitivamente tras agotar todos los reintentos,
      // devolvemos los cupos a Redis y marcamos la reserva como FAILED en Postgres.
      const isLastAttempt = job.attemptsMade >= (job.opts.attempts || 1) - 1;

      if (isLastAttempt) {
        await this.rollbackRedisSeats(eventId, seatsCount);
        await this.reservationRepository.update(reservationId, {
          status: 'FAILED',
        });
      }

      throw error; 
    }
  }

  private async handleCancellation(
    job: Job<ProcessCancellationJobData>,
  ): Promise<{ success: boolean }> {
    const { reservationId, eventId, seatsCount, availableSeats, eventTitle } =
      job.data;

    await job.updateProgress(33);
    await this.cancelSeats(availableSeats, seatsCount, eventId);
    console.log(`Asientos cancelados`);

    await job.updateProgress(66);
    await this.emailService.sendCancellationConfirmation(
      eventTitle,
      seatsCount,
    );
    console.log(`Correo de cancelación enviado a ${eventTitle}`);

    await job.updateProgress(100);
    await this.reservationRepository.update(reservationId, {
      status: 'CANCELLED',
    });
    console.log(`Reserva ${reservationId} cancelada`);

    return { success: true };
  }

  private async reserveSeats(eventId: string, seatsCount: number) {
    await this.eventoRepository.decrement(
      { id: eventId },
      'availableSeats',
      seatsCount,
    );
  }

  // 💡 Si el worker falla, devolvemos el stock a Redis
  private async rollbackRedisSeats(eventId: string, seatsCount: number) {
    const key = `event:${eventId}`;
    // HINCRBY incrementa el valor en el Hash de Redis
    await this.redisService.client.hincrby(key, 'cuposDisponibles', seatsCount);
  }

  private async cancelSeats(
    availableSeats: number,
    seatsCount: number,
    eventId: string,
  ) {
    const availableSeatsEvent = (availableSeats += seatsCount);
    await this.eventoRepository.update(eventId, {
      availableSeats: availableSeatsEvent,
    });
  }
}
