import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
  type OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../module/user/entity/user.entity';
import { UserStatus } from '../../module/user/enums/user.enum';
import { PendingSignup } from '../../module/user/entity/pending-signup.entity';
import { Repository } from 'typeorm';

import * as bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { ResponseUser } from './types/response-user.type';
import { AuthenticatedUser } from './types/authenticated-user.type';
import { JwtService } from '@nestjs/jwt';
import { AccessTokenPayload } from './types/accesstoken-payload.type';
import { LoginAttemptLimiter } from './login/login-attempt-limiter';
import { SignupVerificationRequiredException } from './login/signup-verification-required.exception';

@Injectable()
export class AuthService implements OnModuleInit {
  private missingLoginPasswordHash!: string;

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    private readonly jwtService: JwtService,
    @InjectRepository(PendingSignup)
    private readonly pendingSignups: Repository<PendingSignup>,
    private readonly config: ConfigService,
    private readonly loginAttempts: LoginAttemptLimiter,
  ) {}

  async onModuleInit(): Promise<void> {
    const saltRounds = Number(
      this.config.getOrThrow<string>('BCRYPT_SALT_ROUND'),
    );
    if (!Number.isInteger(saltRounds) || saltRounds < 4 || saltRounds > 31) {
      throw new Error(
        'BCRYPT_SALT_ROUND must be a whole number between 4 and 31.',
      );
    }

    this.missingLoginPasswordHash = await bcrypt.hash(
      randomBytes(32).toString('hex'),
      saltRounds,
    );
  }

  async validateUser(email: string, password: string): Promise<ResponseUser> {
    const [user, pending] = await Promise.all([
      this.userRepo.findOne({
        where: { email },
        select: {
          id: true,
          email: true,
          password: true,
          userRole: true,
          status: true,
        },
      }),
      this.pendingSignups.findOne({
        where: { email },
        select: {
          id: true,
          email: true,
          password: true,
          expiresAt: true,
          codeExpiresAt: true,
        },
      }),
    ]);

    const credential = user ?? pending;
    const isActiveUser = user?.status === UserStatus.ACTIVE;
    const account = (credential?.email ?? email)
      .trim()
      .normalize()
      .toLowerCase();
    const passwordMatches = await this.loginAttempts.checkPassword(
      account,
      async () => {
        const matches = await bcrypt.compare(
          password,
          credential?.password ?? this.missingLoginPasswordHash,
        );
        return matches && (user ? isActiveUser : pending !== null);
      },
      isActiveUser,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user) {
      return { id: user.id, email: user.email, userRole: user.userRole };
    }

    if (pending) {
      if (pending.expiresAt.getTime() <= Date.now()) {
        throw new ForbiddenException({
          statusCode: HttpStatus.FORBIDDEN,
          code: 'SIGNUP_EXPIRED',
          message: 'Your sign-up has expired. Please sign up again.',
        });
      }

      throw new SignupVerificationRequiredException(
        pending.id,
        pending.expiresAt,
        pending.codeExpiresAt ?? pending.expiresAt,
      );
    }

    throw new UnauthorizedException('Invalid email or password');
  }

  async authMe(user: AuthenticatedUser, token: string) {
    const verifyToken = this.jwtService.verify<AccessTokenPayload>(token);
    if (!verifyToken)
      throw new UnauthorizedException(`You're not authorized please login`);

    const userDetail = await this.userRepo.findOneBy({ id: user.id });

    if (!userDetail) throw new NotFoundException('User not found');

    delete verifyToken.sessionVersion;
    return {
      message: 'You are authenticated',
      status: 'success',
      authenticated: true,
      ...verifyToken,
      name: userDetail.name,
    };
  }
}
