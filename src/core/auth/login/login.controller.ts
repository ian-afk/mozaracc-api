import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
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
  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return await this.loginService.login(user, res);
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
