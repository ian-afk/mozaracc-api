import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { html, Mailer } from '@nestjs/mail';

@Injectable()
export class SignupEmailService {
  private readonly logger = new Logger(SignupEmailService.name);

  constructor(private readonly mailer: Mailer) {}

  async sendVerificationCode(
    email: string,
    code: string,
    codeExpiresAt: Date,
  ): Promise<void> {
    const expiry = codeExpiresAt.toUTCString();
    try {
      await this.mailer.send({
        to: email,
        subject: 'Mozar Accounting verification code',
        text: [
          'Use this code to verify your email and finish signing up for Mozar Accounting.',
          code,
          `Keep this code private. It expires at ${expiry}.`,
          `If you didn't start a signup, you can ignore this email.`,
        ].join('\n\n'),
        html: html`
          <!doctype html>
          <html lang="en">
            <head>
              <meta charset="UTF-8" />
              <meta
                name="viewport"
                content="width=device-width, initial-scale=1"
              />
              <title>Mozar Accounting verification code</title>
            </head>
            <body
              style="margin:0;padding:0;background-color:#f3f5f9;color:#14213d;font-family:Arial,Helvetica,sans-serif"
            >
              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                style="background-color:#f3f5f9"
              >
                <tr>
                  <td align="center" style="padding:24px 12px">
                    <table
                      role="presentation"
                      width="100%"
                      cellspacing="0"
                      cellpadding="0"
                      style="max-width:560px;background-color:#ffffff;border:1px solid #dce3ee;border-top:4px solid #2454cc;border-radius:16px"
                    >
                      <tr>
                        <td align="left" style="padding:28px">
                          <p
                            style="margin:0 0 28px;color:#183d91;font-size:17px;font-weight:700"
                          >
                            Mozar Accounting
                          </p>
                          <h1
                            style="margin:0 0 12px;color:#14213d;font-size:30px;line-height:1.2"
                          >
                            Your verification code
                          </h1>
                          <p
                            style="margin:0 0 22px;color:#42516b;font-size:16px;line-height:1.6"
                          >
                            Enter this code to verify your email to finish
                            signing up.
                          </p>
                          <table
                            role="presentation"
                            width="100%"
                            cellspacing="0"
                            cellpadding="0"
                          >
                            <tr>
                              <td
                                style="padding:20px 22px;background-color:#edf3ff;border:1px solid #cddcff;border-radius:12px;color:#1d47b8;font-family:Consolas,'Courier New',monospace;font-size:36px;font-weight:700;line-height:1.2;letter-spacing:0.14em"
                              >
                                ${code}
                              </td>
                            </tr>
                          </table>
                          <p
                            style="margin:18px 0 4px;color:#14213d;font-size:15px;line-height:1.5"
                          >
                            <strong>Keep this code private.</strong>
                          </p>
                          <p
                            style="margin:0 0 24px;color:#42516b;font-size:14px;line-height:1.5"
                          >
                            This code expires at ${expiry}.
                          </p>
                          <table
                            role="presentation"
                            width="100%"
                            cellspacing="0"
                            cellpadding="0"
                          >
                            <tr>
                              <td
                                style="padding:16px 18px;background-color:#f3f5f9;border-radius:10px;color:#42516b;font-size:14px;line-height:1.5"
                              >
                                <strong style="color:#14213d"
                                  >Didn’t start a signup?</strong
                                >
                                You can ignore this email.
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
          </html>
        `,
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
