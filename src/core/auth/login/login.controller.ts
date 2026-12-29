import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { LocalAuthGuard } from '../guard/local-auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { AuthenticatedUser } from '../types/authenticated-user.type';
import { LoginService } from './login.service';
import type { Request, Response } from 'express';
import { Public } from '../decorators/public-route.decorator';

type RefreshCookies = {
  refreshToken: string;
};

@Controller('auth')
export class LoginController {
  constructor(private readonly loginService: LoginService) {}

  @Public()
  @UseGuards(ThrottlerGuard, LocalAuthGuard)
  @Throttle({ default: { limit: 10 } })
  @Post('login')
  async login(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const previousRefreshToken: unknown = req.cookies?.refreshToken;
    return this.loginService.login(user, res, previousRefreshToken);
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Body() refreshToken: { refresh: string },
    @Req() req: Request & { cookies: RefreshCookies },
    @Res({ passthrough: true }) res: Response,
  ) {
    const refresh = req.cookies?.refreshToken;
    const requestToken = await this.loginService.refresh(refresh, res);
    return requestToken;
  }
}
