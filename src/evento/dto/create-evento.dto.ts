import { IsArray, IsDate, IsNumber, IsOptional, IsPositive, IsString, Min } from "class-validator";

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

  @IsString({ each: true })
  @IsArray()
  @IsOptional()
  imagenes!: string[];

  @IsString({ each: true })
  @IsArray()
  @IsOptional()
  tags!: string[];

  @IsString()
  @IsOptional()
  slug?: string;
}
