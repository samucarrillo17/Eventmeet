import { IsNotEmpty, IsNumber, IsPositive, Min } from 'class-validator';

export class CreateReservaDto {
  @IsNumber()
  @IsPositive()
  @Min(1)
  @IsNotEmpty()
  seatsCount!: number;

  @IsNotEmpty()
  eventId!: string;
}
