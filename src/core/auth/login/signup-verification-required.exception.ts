import { ForbiddenException, HttpStatus } from '@nestjs/common';

export class SignupVerificationRequiredException extends ForbiddenException {
  constructor(
    readonly signupId: string,
    readonly expiresAt: Date,
    codeExpiresAt: Date,
  ) {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      code: 'SIGNUP_VERIFICATION_REQUIRED',
      message: 'Please verify your email to finish signing up.',
      signupId,
      expiresAt,
      codeExpiresAt,
    });
  }
}
