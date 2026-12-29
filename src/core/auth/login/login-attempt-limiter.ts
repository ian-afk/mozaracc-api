import {
  HttpException,
  HttpStatus,
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';

const MAX_FAILURES = 3;
const FAILURE_WINDOW_MS = 5 * 60_000;
const COOLDOWN_MS = 60_000;

type LoginAttempts = {
  failures: number[];
  cooldownUntil?: number;
};

@Injectable()
export class LoginAttemptLimiter implements OnModuleInit, OnModuleDestroy {
  private readonly attempts = new Map<string, LoginAttempts>();
  private readonly activeChecks = new Map<string, Promise<void>>();
  private cleanupTimer?: NodeJS.Timeout;

  onModuleInit(): void {
    this.cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [account, { failures, cooldownUntil }] of this.attempts) {
        const expiresAt =
          cooldownUntil ?? (failures.at(-1) ?? 0) + FAILURE_WINDOW_MS;
        if (expiresAt <= now) this.attempts.delete(account);
      }
    }, COOLDOWN_MS).unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupTimer);
  }

  async checkPassword(
    account: string,
    comparePassword: () => Promise<boolean>,
    resetOnMatch: boolean,
  ): Promise<boolean> {
    const previous = this.activeChecks.get(account);
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.activeChecks.set(account, current);

    try {
      await previous;
      const now = Date.now();
      const cooldownUntil = this.attempts.get(account)?.cooldownUntil ?? 0;
      if (cooldownUntil > now) {
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: 'Too many login attempts. Please try again later.',
            retryAfterSeconds: Math.ceil((cooldownUntil - now) / 1000),
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const matches = await comparePassword();
      if (!matches) {
        this.recordFailure(account);
      } else if (resetOnMatch) {
        this.attempts.delete(account);
      }
      return matches;
    } finally {
      if (this.activeChecks.get(account) === current) {
        this.activeChecks.delete(account);
      }
      release();
    }
  }

  private recordFailure(account: string): void {
    const now = Date.now();
    const previous = this.attempts.get(account);
    const failures = previous?.cooldownUntil
      ? []
      : (previous?.failures ?? []).filter(
          (failedAt) => failedAt > now - FAILURE_WINDOW_MS,
        );
    failures.push(now);
    const cooldownUntil =
      failures.length >= MAX_FAILURES ? now + COOLDOWN_MS : undefined;
    this.attempts.set(account, { failures, cooldownUntil });
  }
}
