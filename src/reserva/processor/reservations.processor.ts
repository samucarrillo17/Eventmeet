// reservations.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Job } from 'bullmq';
import { Reserva } from '../entities/reserva.entity';
import { Repository } from 'typeorm';
import { Evento } from '../../evento/entities/evento.entity';
import { Resend } from 'resend';
import { EmailService } from '../email/email.service';

@Processor('reservations')
export class ReservationsProcessor extends WorkerHost {
  constructor(
    @InjectRepository(Reserva)
    private reservationRepository: Repository<Reserva>,
    @InjectRepository(Evento)
    private eventoRepository: Repository<Evento>,
    private emailService: EmailService,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    switch (job.name) {
      case 'process-reservation':
        return await this.handleReservation(job);
      case 'process-cancellation':
        return await this.handleCancellation(job);
    }
  }

  private async handleReservation(job: Job) {
    const { reservationId, userEmail, eventId, seatsCount, availableSeats, eventTitle } =
      job.data;

    await job.updateProgress(33);
    await this.reserveSeats(availableSeats, seatsCount, eventId);
    console.log(`Asientos reservados`)

    await job.updateProgress(66);
    await this.emailService.sendReservationConfirmation(userEmail, eventTitle,seatsCount)
    console.log(`Correo de confirmación enviado a ${userEmail}`)

    await job.updateProgress(100);
    await this.reservationRepository.update(reservationId, {
      status: 'CONFIRMED',
    });
    console.log(`Reserva ${reservationId} confirmada`)

    return { success: true };
  }

  private async handleCancellation(job: Job) {
    const { reservationId, eventId, seatsCount, availableSeats, eventTitle } =
      job.data;

    await job.updateProgress(33);
    await this.cancelSeats(availableSeats, seatsCount, eventId);
    console.log(`Asientos cancelados`)

    await job.updateProgress(66);
    await this.emailService.sendCancellationConfirmation(eventTitle,seatsCount)
    console.log(`Correo de cancelación enviado a ${eventTitle}`)

    await job.updateProgress(100);
    await this.reservationRepository.update(reservationId, {
      status: 'CANCELLED',
    });
    console.log(`Reserva ${reservationId} cancelada`)

    return { success: true };
  }

  private async reserveSeats(
    availableSeats: number,
    seatsCount: number,
    eventId: string,
  ) {

    const availableSeatsEvent = (availableSeats -= seatsCount);
    await this.eventoRepository.update(eventId, {
      availableSeats: availableSeatsEvent,
    });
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
