import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class CreateEventoDto {
  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsString()
  location!: string;

  @IsString()
  date!: Date;

  @IsNumber()
  @Min(1)
  @IsPositive()
  capacity!: number;

  /** Precio del evento; omitir o 0 = gratis. */
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @IsString({ each: true })
  @IsArray()
  @IsOptional()
  imagenes!: string[];

  /** Slugs del catálogo de categorías (ver GET /categorias): de 1 a 3. */
  @IsString({ each: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  categorias!: string[];

  @IsString()
  @IsOptional()
  slug?: string;
}
