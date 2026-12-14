import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../../../core/auth/types/authenticated-user.type';

@Injectable()
export class EstimateAttachmentsGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const actor = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>().user;
    if (!actor) throw new UnauthorizedException();
    if (!['admin', 'super_admin'].includes(actor.userRole))
      throw new ForbiddenException(
        'Only administrators can access estimate attachments',
      );
    return true;
  }
}
