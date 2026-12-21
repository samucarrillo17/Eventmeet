import { ApiProperty } from '@nestjs/swagger';

/** Resumen del evento dentro de una reserva: solo lo que el frontend necesita para listarla. */
export class ReservaEventoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Concierto de rock' })
  title!: string;

  @ApiProperty({ format: 'date-time' })
  date!: Date;

  @ApiProperty({ example: 'Medellín' })
  location!: string;

  @ApiProperty({ example: 'concierto-de-rock' })
  slug!: string;
}
