import { ApiProperty } from '@nestjs/swagger';

export class MensajeDto {
  @ApiProperty({ example: 'Evento eliminado con �xito' })
  message!: string;
}
