import { Controller, Post, Req, Res } from '@nestjs/common';
import type { Response, Request } from 'express';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Public } from '../decorators/public-route.decorator';
import type { AuthenticatedUser } from '../types/authenticated-user.type';
import { LogoutService } from './logout.service';

@Controller('auth')
export class LogoutController {
  constructor(private readonly logoutService: LogoutService) {}

  @Public()
  @Post('logout')
  async signout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken: unknown = req.cookies?.refreshToken;
    return this.logoutService.signout(refreshToken, res);
  }

  @Post('logout-all')
  async signoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.logoutService.signoutAll(user.id, res);
  }
}
