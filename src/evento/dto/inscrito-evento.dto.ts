import { ApiProperty } from '@nestjs/swagger';

/** Usuario inscrito (reserva CONFIRMED) a un evento del organizador. */
export class UsuarioInscritoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Samuel' })
  name!: string;

  @ApiProperty({ example: 'samuel@mail.com' })
  email!: string;
}

/** Inscrito tal como lo ve el organizador: una fila por reserva confirmada. */
export class InscritoEventoDto {
  @ApiProperty({ format: 'uuid' })
  reservaId!: string;

  @ApiProperty({ type: UsuarioInscritoDto })
  user!: UsuarioInscritoDto;

  @ApiProperty({ example: 2, minimum: 1 })
  seatsCount!: number;

  @ApiProperty({ example: 'CONFIRMED', enum: ['CONFIRMED'] })
  status!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;
}
