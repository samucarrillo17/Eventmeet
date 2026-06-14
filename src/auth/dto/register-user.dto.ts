import { IsBoolean, IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class registerUserDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(50)
  password!: string;
}
