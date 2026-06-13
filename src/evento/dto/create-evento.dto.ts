import { IsDate, IsNumber, IsPositive, IsString, Min } from "class-validator";

export class CreateEventoDto {
    @IsString()
    title!: string;

    @IsString()
    description!: string;

    @IsString()
    location!: string;

    @IsString()
    date!: Date;
    
    @IsNumber()
    @Min(1)
    @IsPositive()
    capacity!: number;

}
