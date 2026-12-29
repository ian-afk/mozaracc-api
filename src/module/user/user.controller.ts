import {
  Body,
  Controller,
  Get,
  ParseEnumPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { SignupDto } from './dto/sign-up.dto';
import { PendingSignupIdDto, VerifySignupDto } from './dto/verify-sign-up.dto';
import { SignupRecaptchaService } from './signup-recaptcha.service';
import { Public } from '../../core/auth/decorators/public-route.decorator';
import { RolesGuard } from '../../core/auth/guard/roles-auth.guard';
import { Role } from '../../core/auth/decorators/roles-user.decorator';
import { UserStatus } from './enums/user.enum';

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
  @Post('signup')
  async registerUser(@Body() { recaptchaToken, ...user }: SignupDto) {
    await this.signupRecaptcha.verify(recaptchaToken);
    return this.userService.startSignup(user);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10 } })
  @Post('signup/resend-code')
  resendSignupCode(@Body() { signupId }: PendingSignupIdDto) {
    return this.userService.resendSignupCode(signupId);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 15 } })
  @Post('signup/verify')
  verifySignup(@Body() { signupId, verificationCode }: VerifySignupDto) {
    return this.userService.verifySignup(signupId, verificationCode);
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
