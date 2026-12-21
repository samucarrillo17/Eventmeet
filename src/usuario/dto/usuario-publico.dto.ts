import { ApiProperty } from '@nestjs/swagger';

/** Datos públicos de un usuario: nunca incluye password ni secretos 2FA. */
export class UsuarioPublicoDto {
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
}
