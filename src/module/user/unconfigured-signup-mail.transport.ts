import { MailTransport } from '@nestjs/mail';

export class UnconfiguredSignupMailTransport extends MailTransport {
  send(): Promise<never> {
    return Promise.reject(new Error('Sign-up SMTP is not configured.'));
  }
}
