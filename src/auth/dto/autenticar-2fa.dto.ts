import { ApiProperty } from '@nestjs/swagger';

export class Autenticar2FADto {
  @ApiProperty({
    example: 'Autenticación de dos factores (2FA) confirmada con éxito',
  })
  message!: string;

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

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token!: string;
}
