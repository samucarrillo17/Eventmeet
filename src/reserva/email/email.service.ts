import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';
import type { CreateEmailResponseSuccess } from 'resend';

@Injectable()
export class EmailService {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  async sendReservationConfirmation(
    email: string,
    eventTitle: string,
    seatsCount: number,
  ): Promise<CreateEmailResponseSuccess> {
    const { data, error } = await this.resend.emails.send({
      from: 'Eventify <onboarding@resend.dev>',
      to: 'samucarrillo016@gmail.com',
      subject: '¡Tu reserva está confirmada! 🎉',
      html: `
        <h2>Reserva confirmada</h2>
        <p>Has reservado <strong>${seatsCount}</strong> asiento(s) para el evento <strong>${eventTitle}</strong>.</p>
        <p>Nos vemos en el evento 👌🎟️</p>
      `,
    });

    if (error) {
      throw new Error(`Error enviando email: ${error.message}`);
    }

    return data;
  }

  async sendCancellationConfirmation(
    eventTitle: string,
    seatsCount: number,
  ): Promise<CreateEmailResponseSuccess> {
    const { data, error } = await this.resend.emails.send({
      from: 'Eventify <onboarding@resend.dev>',
      to: 'samucarrillo016@gmail.com',
      subject: '¡Tu reserva ha sido cancelada! 🎉',
      html: `
        <h2>Reserva cancelada</h2>
        <p>Has cancelado tu reserva para el evento <strong>${eventTitle}</strong>.</p>
        <p>Mucha suerte.Ten buen dia 👌</p>
      `,
    });

    if (error) {
      throw new Error(`Error enviando email: ${error.message}`);
    }

    return data;
  }
}
