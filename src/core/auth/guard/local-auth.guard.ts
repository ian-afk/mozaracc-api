import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { SignInDto } from '../dto/sign-in.dto';
import { SignupVerificationRequiredException } from '../login/signup-verification-required.exception';
import { setPendingSignupCookie } from '../../../module/user/pending-signup-cookie';
import { parseCorsOrigins } from '../../../config/cors-origins';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
  private readonly allowedOrigins: string[];

  constructor(config: ConfigService) {
    super();
    this.allowedOrigins = parseCorsOrigins(config.get<string>('CORS_ORIGINS'));
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request<unknown, unknown, Partial<SignInDto>>>();
    if (!request.is('application/json')) {
      throw new UnsupportedMediaTypeException('Send login requests as JSON.');
    }
    const origin = request.get('origin');
    if (origin !== undefined && !this.allowedOrigins.includes(origin)) {
      throw new ForbiddenException('Login origin is not allowed.');
    }
    const { email, password } = request.body ?? {};

    if (
      typeof email !== 'string' ||
      !email ||
      typeof password !== 'string' ||
      !password
    ) {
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
      setPendingSignupCookie(response, error.signupId, error.expiresAt);
    }
    return super.handleRequest<TUser>(error, user, info, context, status);
  }
}
