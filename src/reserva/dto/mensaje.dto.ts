import { ApiProperty } from '@nestjs/swagger';

export class MensajeDto {
  @ApiProperty({ example: 'Reserva cancelada con éxito' })
  message!: string;
}
