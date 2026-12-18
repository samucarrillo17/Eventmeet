import { ApiProperty } from '@nestjs/swagger';

/** Respuesta de POST /reserva/:eventId: la reserva queda pendiente de procesar. */
export class CrearReservaResponseDto {
  @ApiProperty({
    example:
      'Reserva realizada con éxito, te enviaremos un email de confirmación',
  })
  message!: string;

  @ApiProperty({ format: 'uuid' })
  reservaId!: string;
}
