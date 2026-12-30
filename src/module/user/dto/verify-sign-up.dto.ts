import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class PendingSignupIdDto {
  @IsOptional()
  @IsUUID('4')
  signupId?: string;
}

export class VerifySignupDto extends PendingSignupIdDto {
  @IsString()
  @Matches(/^[0-9]{6}$/, {
    message: 'verificationCode must be a six-digit string.',
  })
  verificationCode!: string;
}
