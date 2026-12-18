import { ApiProperty } from '@nestjs/swagger';
import { EventoPublicoDto } from './evento-publico.dto';

/** Respuesta de GET /evento: eventos disponibles y total. */
export class EventosListadoDto {
  @ApiProperty({ type: [EventoPublicoDto] })
  eventos!: EventoPublicoDto[];

  @ApiProperty({ example: 10 })
  total!: number;
}
