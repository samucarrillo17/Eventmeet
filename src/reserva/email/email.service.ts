import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  async sendReservationConfirmation(email: string, eventTitle: string, seatsCount: number) {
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
}
