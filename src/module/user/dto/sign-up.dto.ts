import { IsNotEmpty, IsString } from 'class-validator';
import { CreateUserDto } from './create-user.dto';

export class SignupDto extends CreateUserDto {
  @IsString()
  @IsNotEmpty()
  recaptchaToken!: string;
}
