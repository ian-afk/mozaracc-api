import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../types/authenticated-user.type';
import { Response } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { RefreshToken } from '../entity/refresh-token.entity';
import { Repository } from 'typeorm';

import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { isUUID } from 'class-validator';
import { User } from '../../../module/user/entity/user.entity';
import { UserStatus } from '../../../module/user/enums/user.enum';
import { lockRefreshTokenOwner } from '../lock-refresh-token-owner';
import { authCookieOptions } from '../auth-cookie-options';
import type { AccessTokenPayload } from '../types/accesstoken-payload.type';

@Injectable()
export class LoginService {
  private readonly refreshTokenLifetimeMs: number;

  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    config: ConfigService,
  ) {
    const lifetime = Number(
      config.get<string>('REFRESH_TOKEN_VALIDITY_DURATION_IN_MS', '2592000000'),
    );
    if (!Number.isSafeInteger(lifetime) || lifetime < 1000) {
      throw new Error(
        'REFRESH_TOKEN_VALIDITY_DURATION_IN_MS must be a whole number of milliseconds (at least 1000)',
      );
    }
    this.refreshTokenLifetimeMs = lifetime;
  }

  async login(
    user: AuthenticatedUser,
    res: Response,
    previousRefreshToken?: unknown,
  ) {
    const previousToken = await this.findPreviousRefreshToken(
      user.id,
      previousRefreshToken,
    );
    const session = await this.createSession(user, previousToken);
    if (!session) {
      throw new ConflictException('The session changed. Please log in again.');
    }
    const { accessToken, refreshToken } = session;

    res.cookie('accessToken', accessToken, authCookieOptions);

    res.cookie('refreshToken', refreshToken, {
      ...authCookieOptions,
      maxAge: this.refreshTokenLifetimeMs,
    });

    return {
      message: 'login successfully',
      status: 'success',
      authenticated: true,
    };
  }

  async refresh(refreshToken: string, res: Response) {
    if (refreshToken === undefined) {
      throw new UnauthorizedException('Token already expires or invalid');
    }

    const parts = refreshToken.split('.');
    if (parts.length !== 2) throw new UnauthorizedException();
    const [tokenId, secret] = parts;

    if (!tokenId || !secret) throw new UnauthorizedException();

    const storedToken = await this.refreshRepo.findOne({
      where: { tokenId, revoked: false },
    });

    if (!storedToken) {
      throw new UnauthorizedException();
    }
    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException(`Refresh token expired`);
    }

    const isValid = await bcrypt.compare(secret, storedToken.tokenHash);

    if (!isValid) throw new UnauthorizedException('Invalid refresh token');
    const user = await this.userRepo.findOne({
      where: {
        id: storedToken.userId,
      },
    });

    if (user?.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.createSession(user, storedToken);
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const { accessToken, refreshToken: newRefreshToken } = session;
    res.cookie('accessToken', accessToken, authCookieOptions);

    res.cookie('refreshToken', newRefreshToken, {
      ...authCookieOptions,
      maxAge: this.refreshTokenLifetimeMs,
    });
    return {
      message: 'successfully retrieve new token',
      status: 'success',
    };
  }

  private async findPreviousRefreshToken(userId: string, cookie: unknown) {
    if (typeof cookie !== 'string') return;

    const parts = cookie.split('.');
    const [tokenId, secret] = parts;
    if (parts.length !== 2 || !isUUID(tokenId) || !secret) return;

    const token = await this.refreshRepo.findOne({
      where: { tokenId, userId, revoked: false },
    });
    if (!token || token.expiresAt <= new Date()) return;

    if (await bcrypt.compare(secret, token.tokenHash)) return token;
  }

  private async createSession(
    user: AuthenticatedUser,
    previousToken?: RefreshToken,
  ) {
    const userId = user.id;
    const tokenId = crypto.randomUUID();
    const secret = crypto.randomBytes(32).toString('hex');
    const refreshToken = `${tokenId}.${secret}`;

    const newToken = {
      userId,
      tokenHash: await bcrypt.hash(secret, 10),
      tokenId,
      device: 'indevelopment',
      ipAddress: 'todo',
      expiresAt: new Date(Date.now() + this.refreshTokenLifetimeMs),
    };

    return this.refreshRepo.manager.transaction(async (manager) => {
      const owner = await lockRefreshTokenOwner(manager, userId);
      if (owner.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException();
      }
      const tokens = manager.getRepository(RefreshToken);
      if (previousToken) {
        const result = await tokens.update(
          { id: previousToken.id, revoked: false },
          { revoked: true },
        );
        if (result.affected !== 1) return null;
      }

      const payload: AccessTokenPayload = {
        sub: userId,
        email: user.email,
        userRole: user.userRole,
        sessionVersion: owner.sessionVersion,
      };
      const accessToken = await this.jwtService.signAsync(payload);
      await tokens.save(newToken);
      return { accessToken, refreshToken };
    });
  }
}
