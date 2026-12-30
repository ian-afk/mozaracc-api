import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { isUUID } from 'class-validator';
import type { Response } from 'express';
import { Repository } from 'typeorm';
import { RefreshToken } from '../entity/refresh-token.entity';
import { lockRefreshTokenOwner } from '../lock-refresh-token-owner';
import { authCookieOptions } from '../auth-cookie-options';
import { User } from '../../../module/user/entity/user.entity';

@Injectable()
export class LogoutService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
  ) {}
  async signout(refreshToken: unknown, res: Response) {
    if (refreshToken !== undefined && refreshToken !== '') {
      await this.revokeRefreshToken(refreshToken);
    }

    this.clearAuthCookies(res);
    return { message: 'Logout successfully', status: 'success' };
  }

  async signoutAll(userId: string, res: Response) {
    await this.refreshRepo.manager.transaction(async (manager) => {
      await lockRefreshTokenOwner(manager, userId);
      await manager.increment(User, { id: userId }, 'sessionVersion', 1);
      await manager.update(
        RefreshToken,
        { userId, revoked: false },
        { revoked: true },
      );
    });

    this.clearAuthCookies(res);
    return { message: 'Logged out of all sessions', status: 'success' };
  }

  private clearAuthCookies(res: Response) {
    res.clearCookie('accessToken', authCookieOptions);
    res.clearCookie('refreshToken', authCookieOptions);
  }

  private async revokeRefreshToken(refreshToken: unknown) {
    if (typeof refreshToken !== 'string') throw new UnauthorizedException();

    const parts = refreshToken.split('.');
    const [tokenId, secret] = parts;
    if (parts.length !== 2 || !isUUID(tokenId) || !secret) {
      throw new UnauthorizedException();
    }

    const storedToken = await this.refreshRepo.findOne({
      where: { tokenId, revoked: false },
    });

    if (!storedToken) throw new UnauthorizedException();

    const isValid = await bcrypt.compare(secret, storedToken.tokenHash);
    if (!isValid) throw new UnauthorizedException();

    storedToken.revoked = true;
    await this.refreshRepo.save(storedToken);
  }
}
