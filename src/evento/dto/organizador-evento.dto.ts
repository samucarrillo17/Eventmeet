import { ApiProperty } from '@nestjs/swagger';

/** Subconjunto p�blico del usuario que organiza el evento. */
export class OrganizadorEventoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Samuel' })
  name!: string;

  @ApiProperty({ example: 'samuel@mail.com' })
  email!: string;
}
