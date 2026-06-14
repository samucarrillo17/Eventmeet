import { IsString, MinLength } from "class-validator";

export class TwoFactorCodeDto {
    @IsString()
    @MinLength(6)
    code!: string;
}