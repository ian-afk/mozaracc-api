import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Not, QueryFailedError, Repository } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { User } from './entity/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UserStatus } from './enums/user.enum';
import { UpdateUserDto } from './dto/update-user.dto';
import { PendingSignup } from './entity/pending-signup.entity';
import { SignupEmailService } from './signup-email.service';
import { issueSignupCode, matchesSignupCode } from './signup-verification-code';

function isDuplicateSignupEmail(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
  );
}

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly configSerivce: ConfigService,
    @InjectRepository(PendingSignup)
    private readonly pendingSignups: Repository<PendingSignup>,
    private readonly signupEmail: SignupEmailService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const { email, password } = createUserDto;
    const emailExists = await this.userRepo.findOneBy({
      email,
    });

    if (emailExists) throw new Error('Email already exists');

    const saltRound = Number(
      this.configSerivce.getOrThrow('BCRYPT_SALT_ROUND'),
    );
    const hashedPassword = await bcrypt.hash(password, saltRound);

    const newUser = this.userRepo.create({
      email: createUserDto.email,
      name: createUserDto.name,
      companyName: createUserDto.companyName,
      password: hashedPassword,
      userRole: createUserDto.userRoles,
    });

    const user = await this.userRepo.save(newUser);

    return {
      message: 'User created successfully',
      status: 'success',
      data: {
        ...this.userResponse(user),
        createdByUserId: user.createdByUserId,
      },
    };
  }

  async findAll(status?: UserStatus) {
    const users = await this.userRepo.find({
      where: status ? { status } : undefined,
    });
    return {
      message: 'Retrieve all users successfully',
      status: 'success',
      data: users,
    };
  }

  async findOneUser(id: string) {
    const user = await this.userRepo.findOne({
      where: { id, status: Not(UserStatus.DELETED) },
    });

    if (!user) throw new NotFoundException(`User not found`);
    return user;
  }
  async findOne(id: string) {
    const user = await this.findOneUser(id);
    return {
      message: 'User Retrieve successfully',
      status: 'success',
      data: user,
    };
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findOneUser(id);
    const updateUser = await this.userRepo.update(
      {
        id,
        status: Not(UserStatus.DELETED),
      },
      {
        ...updateUserDto,
      },
    );
    if (updateUser.affected === 0) {
      throw new NotFoundException(`User not found`);
    }

    return {
      message: 'User updated successfully',
      status: 'success',
      data: await this.findOneUser(id),
    };
  }

  async remove(id: string) {
    await this.findOneUser(id);

    await this.userRepo.delete(id);
    return `User deleted successfully`;
  }

  async startSignup(createUserDto: CreateUserDto) {
    const { email, name, companyName, password, confirmPassword } =
      createUserDto;

    if (password !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    const passwordLength = [...password].length;
    if (
      passwordLength < 9 ||
      !/\p{Lu}/u.test(password) ||
      !/\p{Nd}/u.test(password) ||
      !/[\p{P}\p{S}]/u.test(password)
    ) {
      throw new BadRequestException(
        'Use at least 9 characters, including an uppercase letter, a number, and a special character.',
      );
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException(
        'Password is too long. Try a shorter password.',
      );
    }
    this.getMaxSignupVerificationAttempts();
    const pendingLifetimeMs = this.getSignupLifetimeMs(
      'DEFAULT_PENDING_SIGNUP_LIFETIME_MINUTES',
    );
    const resendCooldownMs = this.getSignupResendCooldownMs();

    if (await this.userRepo.existsBy({ email })) {
      throw new ConflictException('A sign-up already exists for this email.');
    }

    const saltRounds = Number(
      this.configSerivce.getOrThrow('BCRYPT_SALT_ROUND'),
    );
    const passwordHash = await bcrypt.hash(password, saltRounds);
    const id = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + pendingLifetimeMs);
    const { code, codeExpiresAt, verificationCodeHash } = issueSignupCode({
      id,
      now,
      expiresAt,
      lifetimeMs: this.getSignupLifetimeMs(
        'DEFAULT_SIGNUP_CODE_LIFETIME_MINUTES',
      ),
      secret: this.configSerivce.get<string>('SIGNUP_CODE_SECRET'),
    });
    const resendAvailableAt = new Date(
      Math.min(now.getTime() + resendCooldownMs, expiresAt.getTime()),
    );

    const pendingSignup = {
      id,
      email,
      name,
      companyName,
      password: passwordHash,
      verificationCodeHash,
      expiresAt,
      codeExpiresAt,
      resendAvailableAt,
      codeSentAt: null,
      verificationAttempts: 0,
    };

    const result = await this.pendingSignups.update(
      { email, expiresAt: LessThanOrEqual(now) },
      pendingSignup,
    );
    if (!result.affected) {
      try {
        await this.pendingSignups.insert(pendingSignup);
      } catch (error) {
        if (isDuplicateSignupEmail(error)) {
          throw new ConflictException(
            'A sign-up already exists for this email.',
          );
        }
        throw error;
      }
    }

    void this.deliverInitialSignupCode(
      id,
      email,
      code,
      codeExpiresAt,
      verificationCodeHash,
    ).catch(() => {
      this.logger.error('Could not update sign-up email delivery status.');
    });

    return this.signupReceipt(
      id,
      expiresAt,
      codeExpiresAt,
      resendAvailableAt,
      'Sign-up pending email verification.',
    );
  }

  async getSignupSession(signupId: string) {
    const pending = await this.pendingSignups.findOne({
      where: { id: signupId },
      select: { expiresAt: true, codeExpiresAt: true, resendAvailableAt: true },
    });
    if (!pending || pending.expiresAt.getTime() <= Date.now()) return null;

    return {
      expiresAt: pending.expiresAt,
      codeExpiresAt: pending.codeExpiresAt ?? pending.expiresAt,
      resendAvailableAt: pending.resendAvailableAt,
    };
  }

  async resendSignupCode(signupId: string) {
    const maxAttempts = this.getMaxSignupVerificationAttempts();
    const resendCooldownMs = this.getSignupResendCooldownMs();
    const delivery = await this.pendingSignups.manager.transaction(
      async (manager) => {
        const pendingSignups = manager.getRepository(PendingSignup);
        const pending = await pendingSignups.findOne({
          where: { id: signupId },
          select: {
            id: true,
            email: true,
            expiresAt: true,
            codeExpiresAt: true,
            resendAvailableAt: true,
            verificationAttempts: true,
            verificationCodeHash: true,
          },
          lock: { mode: 'pessimistic_write' },
        });

        const now = new Date();
        if (!pending || pending.expiresAt <= now) {
          throw new BadRequestException(
            'Sign-up expired. Please sign up again.',
          );
        }
        if (pending.verificationAttempts >= maxAttempts) {
          throw new HttpException(
            'Verification attempt limit reached. Please wait until sign-up expires to try again.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        const retryAt = Math.max(
          (pending.codeExpiresAt ?? pending.expiresAt).getTime(),
          pending.resendAvailableAt?.getTime() ?? 0,
        );
        if (retryAt > now.getTime()) {
          throw new HttpException(
            {
              statusCode: HttpStatus.TOO_MANY_REQUESTS,
              message:
                'Please wait before requesting another verification code.',
              retryAfterSeconds: Math.ceil((retryAt - now.getTime()) / 1000),
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        const { code, codeExpiresAt, verificationCodeHash } = issueSignupCode({
          id: pending.id,
          now,
          expiresAt: pending.expiresAt,
          lifetimeMs: this.getSignupLifetimeMs(
            'DEFAULT_SIGNUP_CODE_LIFETIME_MINUTES',
          ),
          secret: this.configSerivce.get<string>('SIGNUP_CODE_SECRET'),
          previousHash: pending.verificationCodeHash,
        });
        const resendAvailableAt = new Date(
          Math.min(
            now.getTime() + resendCooldownMs,
            pending.expiresAt.getTime(),
          ),
        );
        await pendingSignups.update(pending.id, {
          codeExpiresAt,
          verificationCodeHash,
          resendAvailableAt,
          codeSentAt: null,
        });

        return {
          email: pending.email,
          expiresAt: pending.expiresAt,
          code,
          codeExpiresAt,
          resendAvailableAt,
          verificationCodeHash,
        };
      },
    );

    const {
      email,
      expiresAt,
      code,
      codeExpiresAt,
      resendAvailableAt,
      verificationCodeHash,
    } = delivery;
    try {
      await this.signupEmail.sendVerificationCode(email, code, codeExpiresAt);
    } catch (error) {
      await this.expireSignupCode(signupId, verificationCodeHash);
      throw error;
    }

    await this.recordCodeSent(signupId, verificationCodeHash);
    return this.signupReceipt(
      signupId,
      expiresAt,
      codeExpiresAt,
      resendAvailableAt,
      'Verification code sent. Check your email to finish signing up.',
    );
  }

  async verifySignup(signupId: string, code: string) {
    const maxAttempts = this.getMaxSignupVerificationAttempts();
    const user = await this.pendingSignups.manager.transaction(
      async (manager) => {
        const pendingSignups = manager.getRepository(PendingSignup);
        const pending = await pendingSignups.findOne({
          where: { id: signupId },
          select: {
            id: true,
            email: true,
            name: true,
            companyName: true,
            password: true,
            verificationCodeHash: true,
            expiresAt: true,
            codeExpiresAt: true,
            verificationAttempts: true,
          },
          lock: { mode: 'pessimistic_write' },
        });

        const now = Date.now();
        if (
          !pending ||
          pending.expiresAt.getTime() <= now ||
          (pending.codeExpiresAt ?? pending.expiresAt).getTime() <= now ||
          pending.verificationAttempts >= maxAttempts
        ) {
          return null;
        }

        const secret = this.configSerivce.get<string>('SIGNUP_CODE_SECRET');
        if (!matchesSignupCode(pending, code, secret)) {
          await pendingSignups.increment(
            { id: pending.id },
            'verificationAttempts',
            1,
          );
          return null;
        }

        const users = manager.getRepository(User);
        const newUser = users.create({
          email: pending.email,
          name: pending.name,
          companyName: pending.companyName,
          password: pending.password,
          userRole: 'client',
        });

        try {
          const createdUser = await users.save(newUser);
          await pendingSignups.delete(pending.id);
          return createdUser;
        } catch (error) {
          if (isDuplicateSignupEmail(error)) {
            throw new ConflictException(
              'A sign-up already exists for this email.',
            );
          }
          throw error;
        }
      },
    );

    if (!user) {
      throw new BadRequestException(
        'Verification code is invalid, expired, or the attempt limit was reached.',
      );
    }

    return {
      message: 'User registered successfully',
      status: 'success' as const,
      data: this.userResponse(user),
    };
  }

  private userResponse(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      companyName: user.companyName,
      userRole: user.userRole,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private getMaxSignupVerificationAttempts(): number {
    const attempts = Number(
      this.configSerivce.get<string>('MAX_SIGNUP_VERIFICATION_ATTEMPTS'),
    );
    if (!Number.isSafeInteger(attempts) || attempts < 1) {
      this.logger.error(
        'MAX_SIGNUP_VERIFICATION_ATTEMPTS must be a positive whole number.',
      );
      throw new ServiceUnavailableException(
        'Sign-up is temporarily unavailable.',
      );
    }
    return attempts;
  }

  private getSignupResendCooldownMs(): number {
    const seconds = Number(
      this.configSerivce.get<string>('SIGNUP_RESEND_COOLDOWN_SECONDS') ?? 60,
    );
    const cooldownMs = seconds * 1000;
    if (
      !Number.isInteger(seconds) ||
      !Number.isSafeInteger(cooldownMs) ||
      seconds < 1
    ) {
      throw new ServiceUnavailableException(
        'Sign-up is temporarily unavailable.',
      );
    }
    return cooldownMs;
  }

  private getSignupLifetimeMs(
    key:
      | 'DEFAULT_SIGNUP_CODE_LIFETIME_MINUTES'
      | 'DEFAULT_PENDING_SIGNUP_LIFETIME_MINUTES',
  ): number {
    const minutes = Number(this.configSerivce.get<string>(key));
    const lifetimeMs = minutes * 60_000;
    if (
      !Number.isSafeInteger(minutes) ||
      !Number.isSafeInteger(lifetimeMs) ||
      minutes < 1
    ) {
      throw new ServiceUnavailableException(
        'Sign-up is temporarily unavailable.',
      );
    }
    return lifetimeMs;
  }

  private async deliverInitialSignupCode(
    id: string,
    email: string,
    code: string,
    codeExpiresAt: Date,
    verificationCodeHash: string,
  ): Promise<void> {
    try {
      await this.signupEmail.sendVerificationCode(email, code, codeExpiresAt);
    } catch {
      await this.expireSignupCode(id, verificationCodeHash);
      return;
    }
    await this.recordCodeSent(id, verificationCodeHash);
  }

  private async expireSignupCode(
    id: string,
    verificationCodeHash: string,
  ): Promise<void> {
    await this.pendingSignups.update(
      { id, verificationCodeHash },
      { codeExpiresAt: new Date() },
    );
  }

  private async recordCodeSent(
    id: string,
    verificationCodeHash: string,
  ): Promise<void> {
    await this.pendingSignups.update(
      { id, verificationCodeHash },
      { codeSentAt: new Date() },
    );
  }

  private signupReceipt(
    signupId: string,
    expiresAt: Date,
    codeExpiresAt: Date,
    resendAvailableAt: Date,
    message: string,
  ) {
    return {
      message,
      status: 'pending_verification' as const,
      data: { signupId, expiresAt, codeExpiresAt, resendAvailableAt },
    };
  }
}
