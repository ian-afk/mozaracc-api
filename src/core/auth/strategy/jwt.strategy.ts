import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AccessTokenPayload } from '../types/accesstoken-payload.type';

const extractAccessTokenFromCookie = (request: Request): string | null => {
  const cookies: unknown = request.cookies;

  if (
    typeof cookies !== 'object' ||
    cookies === null ||
    !('accessToken' in cookies)
  ) {
    return null;
  }

  const accessToken = cookies.accessToken;
  return typeof accessToken === 'string' ? accessToken : null;
};
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        extractAccessTokenFromCookie,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: AccessTokenPayload) {
    return {
      id: payload.sub,
      email: payload.email,
      userRole: payload.userRole,
    };
  }
}
