import { ApiProperty } from '@nestjs/swagger';
import { EventoImagenDto } from './evento-imagen.dto';
import { OrganizadorEventoDto } from './organizador-evento.dto';
import { CategoriaPublicaDto } from '../../categoria/dto/categoria-publica.dto';

/** Evento sin la entidad completa: forma de todas las respuestas. */
export class EventoPublicoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Concierto de rock' })
  title!: string;

  @ApiProperty({ example: 'Una noche de m�sica en vivo' })
  description!: string;

  @ApiProperty({ format: 'date-time' })
  date!: Date;

  @ApiProperty({ example: 'Medell�n' })
  location!: string;

  @ApiProperty({ example: 100 })
  capacity!: number;

  @ApiProperty({ example: 100 })
  availableSeats!: number;

  @ApiProperty({ example: 25000, description: 'Precio del evento; 0 = gratis' })
  price!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: [CategoriaPublicaDto] })
  categorias!: CategoriaPublicaDto[];

  @ApiProperty({ example: 'concierto-de-rock' })
  slug!: string;

  @ApiProperty({ type: [EventoImagenDto] })
  imagenes!: EventoImagenDto[];

  @ApiProperty({ type: OrganizadorEventoDto })
  organizer!: OrganizadorEventoDto;
}
