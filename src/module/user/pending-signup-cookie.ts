import { isUUID } from 'class-validator';
import type { CookieOptions, Request, Response } from 'express';

const cookieName = 'pendingSignup';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/user/signup',
};

export function setPendingSignupCookie(
  response: Response,
  signupId: string,
  expiresAt: Date,
) {
  response.cookie(cookieName, signupId, {
    ...cookieOptions,
    expires: expiresAt,
  });
}

export function readPendingSignupCookie(request: Request): string | undefined {
  const id = (request.cookies as Record<string, unknown> | undefined)?.[
    cookieName
  ];
  return typeof id === 'string' && isUUID(id, '4') ? id : undefined;
}

export function clearPendingSignupCookie(response: Response) {
  response.clearCookie(cookieName, cookieOptions);
}
