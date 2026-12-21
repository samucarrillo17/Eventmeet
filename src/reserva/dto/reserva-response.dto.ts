import { ApiProperty } from '@nestjs/swagger';
import { ReservaEventoDto } from './reserva-evento.dto';

/** Reserva del usuario autenticado tal como la consume el frontend. */
export class ReservaResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 2, minimum: 1 })
  seatsCount!: number;

  @ApiProperty({
    example: 'CONFIRMED',
    enum: ['PENDING', 'PROCESSING', 'CONFIRMED', 'CANCELLED', 'FAILED'],
  })
  status!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: ReservaEventoDto, nullable: true })
  event!: ReservaEventoDto | null;
}
