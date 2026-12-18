import { ApiProperty } from '@nestjs/swagger';

/** Respuesta del login cuando el usuario tiene 2FA activo y todavía falta verificarlo. */
export class LoginRequiere2FADto {
  @ApiProperty({
    example: true,
    enum: [true],
    description:
      'Siempre true: indica al frontend que debe pedir el código 2FA.',
  })
  require2FA!: true;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id!: string;

  @ApiProperty({
    example: 'Luis',
  })
  name!: string;

  @ApiProperty({
    example: 'ejemplo@test.com',
  })
  email!: string;

  @ApiProperty({
    example: 'true',
  })
  isActive!: boolean;

  @ApiProperty({ example: 'Requiere la validacion de 2FA' })
  message!: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token!: string;
}
