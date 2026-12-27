import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../types/authenticated-user.type';
import { Response } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { RefreshToken } from '../entity/refresh-token.entity';
import { Repository } from 'typeorm';

import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { User } from '../../../module/user/entity/user.entity';

@Injectable()
export class LoginService {
  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(RefreshToken)
    private readonly refreshRepo: Repository<RefreshToken>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async login(user: AuthenticatedUser, res: Response) {
    const payload = {
      email: user.email,
      sub: user.id,
      userRole: user.userRole,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    const refreshToken = await this.createRefreshToken(user.id);

    res.cookie('accessToken', accessToken, {
      secure: true,
      httpOnly: true,
    });

    res.cookie('refreshToken', refreshToken, {
      secure: true,
      httpOnly: true,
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

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    storedToken.revoked = true;
    await this.refreshRepo.save(storedToken);

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      userRole: user.userRole,
    });

    const newRefreshToken = await this.createRefreshToken(storedToken.userId);
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: true,
    });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    return {
      message: 'successfully retrieve new token',
      status: 'success',
    };
  }

  private async createRefreshToken(userId: string) {
    const tokenId = crypto.randomUUID();
    const secret = crypto.randomBytes(32).toString('hex');
    const refreshToken = `${tokenId}.${secret}`;

    await this.refreshRepo.save({
      userId,
      tokenHash: await bcrypt.hash(secret, 10),
      tokenId: tokenId,
      device: 'indevelopment',
      ipAddress: 'todo',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return refreshToken;
  }
}
