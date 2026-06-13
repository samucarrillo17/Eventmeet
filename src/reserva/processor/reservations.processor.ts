// reservations.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Job } from 'bullmq';
import { Reserva } from '../entities/reserva.entity';
import { Repository } from 'typeorm';
import { Evento } from '../../evento/entities/evento.entity';
import { Resend } from 'resend';
import { EmailService } from '../email/email.service';

@Processor('reservations') // debe coincidir con el nombre de la cola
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
    }
  }

  private async handleReservation(job: Job) {
    const { reservationId, userEmail, eventId, seatsCount, availableSeats, eventTitle } =
      job.data;

    await job.updateProgress(33);
    await this.reserveSeats(availableSeats, seatsCount, eventId);
    console.log(`Asientos reservados`);

    await job.updateProgress(66);
    await this.emailService.sendReservationConfirmation(userEmail, eventTitle,seatsCount);
    console.log(`Correo de confirmación enviado a ${userEmail}`);

    await job.updateProgress(100);
    await this.reservationRepository.update(reservationId, {
      status: 'CONFIRMED',
    });
    console.log(`Reserva ${reservationId} confirmada`);

    return { success: true };
  }

  private async reserveSeats(
    availableSeats: number,
    seatsCount: number,
    eventId: string,
  ) {
    // Actualizamos el número de asientos disponibles en el evento y creamos la reserva y la guardamos en la base de datos
    const availableSeatsEvent = (availableSeats -= seatsCount);
    await this.eventoRepository.update(eventId, {
      availableSeats: availableSeatsEvent,
    });
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  
}
