import {
  BadRequestException,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';
import { SignInDto } from '../dto/sign-in.dto';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ body: Partial<SignInDto> }>();
    const { email, password } = request.body ?? {};

    if (!email || !password) {
      throw new BadRequestException({
        message: 'Email and Password are required',
        status: 'error',
      });
    }

    return super.canActivate(context);
  }
}
