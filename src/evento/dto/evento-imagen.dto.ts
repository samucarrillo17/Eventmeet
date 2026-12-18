import { ApiProperty } from '@nestjs/swagger';

/** Imagen de un evento tal como se devuelve en las respuestas. */
export class EventoImagenDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'https://mi-bucket.s3.amazonaws.com/eventos/foto.jpg' })
  url!: string;
}
