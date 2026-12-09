import { Controller, Get, Req } from '@nestjs/common';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthenticatedUser } from './types/authenticated-user.type';
import type { Request } from 'express';
import { AuthService } from './auth.service';

type TokenCookies = {
  accessToken: string;
};
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  @Get('me')
  async getAuthMe(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request & { cookies: TokenCookies },
  ) {
    const token = req.cookies?.accessToken;
    const getme = await this.authService.authMe(user, token);
    return getme;
  }
}
