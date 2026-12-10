import { IsEmail, IsNotEmpty, IsString, Min } from 'class-validator';

export class SignInDto {
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @IsString()
  @Min(6)
  @IsNotEmpty()
  password!: string;
}
