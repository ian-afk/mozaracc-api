import { ServiceUnavailableException } from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

export function generateSignupVerificationCode(): string {
  return randomInt(1_000_000).toString().padStart(6, '0');
}

export function issueSignupCode({
  id,
  now,
  expiresAt,
  lifetimeMs,
  secret,
  previousHash,
}: {
  id: string;
  now: Date;
  expiresAt: Date;
  lifetimeMs: number;
  secret: string | undefined;
  previousHash?: string;
}) {
  let code: string;
  let verificationCodeHash: string;
  do {
    code = generateSignupVerificationCode();
    verificationCodeHash = hashSignupCode(id, code, secret);
  } while (previousHash === verificationCodeHash || previousHash === code);

  return {
    code,
    verificationCodeHash,
    codeExpiresAt: new Date(
      Math.min(now.getTime() + lifetimeMs, expiresAt.getTime()),
    ),
  };
}

export function matchesSignupCode(
  pending: { id: string; verificationCodeHash: string },
  code: string,
  secret: string | undefined,
): boolean {
  const storedCode = pending.verificationCodeHash;
  if (!/^[0-9a-f]{64}$/.test(storedCode)) {
    return false;
  }

  const submittedHash = hashSignupCode(pending.id, code, secret);
  return timingSafeEqual(Buffer.from(storedCode), Buffer.from(submittedHash));
}

function hashSignupCode(
  id: string,
  code: string,
  secret: string | undefined,
): string {
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new ServiceUnavailableException(
      'Sign-up is temporarily unavailable.',
    );
  }

  return createHmac('sha256', secret).update(`${id}:${code}`).digest('hex');
}
