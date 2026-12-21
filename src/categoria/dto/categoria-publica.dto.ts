import { ApiProperty } from '@nestjs/swagger';
import { Categoria } from '../entities/categoria.entity';

/** Categoría tal como se devuelve en respuestas y en GET /categorias. */
export class CategoriaPublicaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'musica' })
  slug!: string;

  @ApiProperty({ example: 'Música' })
  nombre!: string;

  @ApiProperty({ example: 'Conciertos, festivales y DJ sets', nullable: true })
  descripcion!: string | null;

  @ApiProperty({ example: 'music', nullable: true })
  icono!: string | null;

  @ApiProperty({ example: '#8b5cf6', nullable: true })
  color!: string | null;

  @ApiProperty({ example: 1 })
  orden!: number;
}

/** Forma única de exponer una categoría: nunca se devuelve la entidad cruda. */
export function aCategoriaPublicaDto(
  categoria: Categoria,
): CategoriaPublicaDto {
  return {
    id: categoria.id,
    slug: categoria.slug,
    nombre: categoria.nombre,
    descripcion: categoria.descripcion,
    icono: categoria.icono,
    color: categoria.color,
    orden: categoria.orden,
  };
}
