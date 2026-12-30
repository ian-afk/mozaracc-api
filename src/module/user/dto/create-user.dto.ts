import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateUserDto {
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({})
  email!: string;

  @IsNotEmpty({ message: 'Name is required' })
  @IsString()
  @MaxLength(255, { message: 'Name must be 255 characters or fewer.' })
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255, { message: 'Company name must be 255 characters or fewer.' })
  companyName!: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  password!: string;

  @IsString()
  @IsNotEmpty({ message: 'Confirm password is required' })
  confirmPassword!: string;

  @IsString({ each: true })
  @IsOptional()
  userRoles!: string;
}
