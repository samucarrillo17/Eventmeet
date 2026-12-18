import { ApiProperty } from '@nestjs/swagger';

export class MensajeDto {
  @ApiProperty({ example: 'Sesión cerrada con éxito' })
  message!: string;
}
