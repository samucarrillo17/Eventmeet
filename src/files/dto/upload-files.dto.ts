import { ApiProperty } from '@nestjs/swagger';

/** Archivos que se envían en el campo `image` del formulario multipart. */
export class UploadFilesDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    description: 'Hasta 3 imágenes en el campo `image`',
  })
  image!: Express.Multer.File[];
}
