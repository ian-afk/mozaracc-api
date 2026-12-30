import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { User } from '../../../module/user/entity/user.entity';
import { UserStatus } from '../../../module/user/enums/user.enum';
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
  constructor(
    configService: ConfigService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        extractAccessTokenFromCookie,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: AccessTokenPayload) {
    const { sub, sessionVersion = 0 } = payload;
    if (
      typeof sub !== 'string' ||
      !sub ||
      !Number.isSafeInteger(sessionVersion) ||
      sessionVersion < 0
    ) {
      throw new UnauthorizedException();
    }
    const active = await this.userRepo.existsBy({
      id: sub,
      status: UserStatus.ACTIVE,
      sessionVersion,
    });
    if (!active) throw new UnauthorizedException();

    return {
      id: payload.sub,
      email: payload.email,
      userRole: payload.userRole,
    };
  }
}
