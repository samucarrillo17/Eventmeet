import { ApiProperty } from '@nestjs/swagger';

export class Generar2FADto {
  @ApiProperty({ example: 'JBSWY3DPEHPK3PXP' })
  secret!: string;

  @ApiProperty({ example: 'data:image/png;base64,iVBORw0KGgo...' })
  qrCode!: string;
}
