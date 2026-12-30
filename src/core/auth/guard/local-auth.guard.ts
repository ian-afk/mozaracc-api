import {
  BadRequestException,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { SignInDto } from '../dto/sign-in.dto';
import { SignupVerificationRequiredException } from '../login/signup-verification-required.exception';
import { setPendingSignupCookie } from '../../../module/user/pending-signup-cookie';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ body: Partial<SignInDto> }>();
    const { email, password } = request.body ?? {};

    if (!email || !password) {
      throw new BadRequestException({
        message: 'Email and Password are required',
        status: 'error',
      });
    }

    return super.canActivate(context);
  }

  handleRequest<TUser>(
    error: unknown,
    user: TUser,
    info: unknown,
    context: ExecutionContext,
    status?: unknown,
  ): TUser {
    if (error instanceof SignupVerificationRequiredException) {
      const http = context.switchToHttp();
      const response = http.getResponse<Response>();
      response.setHeader('Cache-Control', 'no-store');
      if (http.getRequest<Request>().is('application/json')) {
        setPendingSignupCookie(response, error.signupId, error.expiresAt);
      }
    }
    return super.handleRequest<TUser>(error, user, info, context, status);
  }
}
