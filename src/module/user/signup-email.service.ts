import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Mailer } from '@nestjs/mail';

@Injectable()
export class SignupEmailService {
  private readonly logger = new Logger(SignupEmailService.name);

  constructor(private readonly mailer: Mailer) {}

  async sendVerificationCode(
    email: string,
    code: string,
    codeExpiresAt: Date,
  ): Promise<void> {
    try {
      await this.mailer.send({
        to: email,
        subject: 'Mozar Accounting verification code',
        text: [
          'To finish signing up with Mozar Accounting please input the following 6 digit code:',
          code,
          `This code expires at ${codeExpiresAt.toUTCString()}.`,
          'If you did not request this code, you can ignore this email.',
        ].join('\n\n'),
        signal: AbortSignal.timeout(
          Math.max(0, Math.min(10_000, codeExpiresAt.getTime() - Date.now())),
        ),
      });
    } catch {
      this.logger.warn('Could not deliver a sign-up verification email.');
      throw new ServiceUnavailableException(
        'Could not send the verification code. Please try again.',
      );
    }
  }
}
