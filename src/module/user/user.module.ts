import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailModule, SmtpTransport } from '@nestjs/mail';
import { UserService } from './user.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entity/user.entity';
import { PendingSignup } from './entity/pending-signup.entity';
import { UserController } from './user.controller';
import { SignupEmailService } from './signup-email.service';
import { SignupRecaptchaService } from './signup-recaptcha.service';
import { UnconfiguredSignupMailTransport } from './unconfigured-signup-mail.transport';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, PendingSignup]),
    MailModule.forRootAsync({
      isGlobal: false,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('SIGNUP_SMTP_URL')?.trim();
        const from = config.get<string>('SIGNUP_EMAIL_FROM')?.trim();

        return {
          from,
          transport:
            url && from
              ? new SmtpTransport({ url })
              : new UnconfiguredSignupMailTransport(),
          retry: false,
        };
      },
    }),
  ],
  providers: [UserService, SignupRecaptchaService, SignupEmailService],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule {}
