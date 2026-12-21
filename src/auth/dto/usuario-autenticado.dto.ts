import { ApiProperty } from '@nestjs/swagger';

/** Respuesta de register y del login que no requiere 2FA. */
export class UsuarioAutenticadoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Samuel' })
  name!: string;

  @ApiProperty({ example: 'samuel@mail.com' })
  email!: string;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ example: true })
  isTwoFactorEnabled!: boolean;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token!: string;
}
