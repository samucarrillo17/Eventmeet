import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, Min } from 'class-validator';

export class CreateReservaDto {
  @ApiProperty({ example: 2, minimum: 1 })
  @IsNumber()
  @IsPositive()
  @Min(1)
  @IsNotEmpty()
  seatsCount!: number;

}
