import { ApiProperty } from '@nestjs/swagger';
import { EventoPublicoDto } from '../../evento/dto/evento-publico.dto';
import { UsuarioPublicoDto } from './usuario-publico.dto';

/** Respuesta de GET /usuario?name=: usuario junto a los eventos que organiza. */
export class UsuarioConEventosDto extends UsuarioPublicoDto {
  @ApiProperty({ type: [EventoPublicoDto] })
  organizedEvents!: EventoPublicoDto[];
}
