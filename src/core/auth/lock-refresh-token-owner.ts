import { UnauthorizedException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { User } from '../../module/user/entity/user.entity';

export async function lockRefreshTokenOwner(
  manager: EntityManager,
  userId: string,
) {
  // Serialize token issuance and account-wide revocation on the same row.
  const user = await manager.findOne(User, {
    select: { id: true, status: true, sessionVersion: true },
    where: { id: userId },
    lock: { mode: 'pessimistic_write' },
  });

  if (!user) throw new UnauthorizedException();
  return user;
}
