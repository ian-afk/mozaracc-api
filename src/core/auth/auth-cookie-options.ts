import type { CookieOptions } from 'express';

export const authCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
} as const satisfies CookieOptions;
