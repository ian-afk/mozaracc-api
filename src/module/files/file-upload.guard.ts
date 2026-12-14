import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class FileUploadGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const origin = request.get('origin');
    const allowed = (
      this.config.get<string>('CORS_ORIGINS') ?? 'http://localhost:5173'
    )
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    if (origin && allowed.includes(origin)) return true;
    if (
      !origin &&
      !request.cookies?.accessToken &&
      /^Bearer\s+\S+$/i.test(request.get('authorization') ?? '')
    )
      return true;
    throw new ForbiddenException('Upload origin is not allowed');
  }
}
