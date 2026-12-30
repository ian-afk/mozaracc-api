import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  ParseEnumPipe,
  Post,
  Query,
  Req,
  Res,
  UnsupportedMediaTypeException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { SignupDto } from './dto/sign-up.dto';
import { PendingSignupIdDto, VerifySignupDto } from './dto/verify-sign-up.dto';
import { SignupRecaptchaService } from './signup-recaptcha.service';
import { Public } from '../../core/auth/decorators/public-route.decorator';
import { RolesGuard } from '../../core/auth/guard/roles-auth.guard';
import { Role } from '../../core/auth/decorators/roles-user.decorator';
import { UserStatus } from './enums/user.enum';
import {
  clearPendingSignupCookie,
  readPendingSignupCookie,
  setPendingSignupCookie,
} from './pending-signup-cookie';

function requireSignupId(request: Request, explicitId: string | undefined) {
  if (!explicitId && !request.is('application/json')) {
    throw new UnsupportedMediaTypeException('Send signup requests as JSON.');
  }
  const signupId = explicitId ?? readPendingSignupCookie(request);
  if (!signupId) {
    throw new BadRequestException('Sign-up expired. Please sign up again.');
  }
  return signupId;
}

@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly signupRecaptcha: SignupRecaptchaService,
  ) {}

  @UseGuards(RolesGuard)
  @Role('admin')
  @Post('create')
  createUser(@Body() createUserDto: CreateUserDto) {
    const createdUser = this.userService.create(createUserDto);
    return createdUser;
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5 } })
  @Header('Cache-Control', 'no-store')
  @Post('signup')
  async registerUser(
    @Body() { recaptchaToken, ...user }: SignupDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.signupRecaptcha.verify(recaptchaToken);
    const receipt = await this.userService.startSignup(user);
    setPendingSignupCookie(
      response,
      receipt.data.signupId,
      receipt.data.expiresAt,
    );
    return receipt;
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30 } })
  @Header('Cache-Control', 'no-store')
  @Get('signup/session')
  async getSignupSession(@Req() request: Request) {
    const signupId = readPendingSignupCookie(request);
    return {
      data: signupId ? await this.userService.getSignupSession(signupId) : null,
    };
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10 } })
  @Header('Cache-Control', 'no-store')
  @Post('signup/resend-code')
  resendSignupCode(
    @Body() { signupId }: PendingSignupIdDto,
    @Req() request: Request,
  ) {
    return this.userService.resendSignupCode(
      requireSignupId(request, signupId),
    );
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 15 } })
  @Header('Cache-Control', 'no-store')
  @Post('signup/verify')
  async verifySignup(
    @Body() { signupId, verificationCode }: VerifySignupDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const cookieId = readPendingSignupCookie(request);
    const pendingId = requireSignupId(request, signupId);
    const result = await this.userService.verifySignup(
      pendingId,
      verificationCode,
    );
    if (pendingId === cookieId) {
      clearPendingSignupCookie(response);
    }
    return result;
  }

  @UseGuards(RolesGuard)
  @Role('admin')
  @Get()
  async getAllUser(
    @Query('status', new ParseEnumPipe(UserStatus, { optional: true }))
    status?: UserStatus,
  ) {
    return await this.userService.findAll(status);
  }
}
