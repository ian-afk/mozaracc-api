import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../types/authenticated-user.type';
import { Response } from 'express';

@Injectable()
export class LoginService {
  constructor(private readonly jwtService: JwtService) {}

  async login(user: AuthenticatedUser, res: Response) {
    const payload = {
      email: user.email,
      sub: user.id,
      userRole: user.userRole,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    res.cookie('accessToken', accessToken, {
      secure: true,
      httpOnly: true,
    });

    return {
      message: 'login successfully',
      status: 'success',
      authenticated: true,
    };
  }
}
