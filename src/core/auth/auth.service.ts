import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../module/user/entity/user.entity';
import { Repository } from 'typeorm';

import * as bcrypt from 'bcrypt';
import { ResponseUser } from './types/response-user.type';

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async validateUser(email: string, password: string): Promise<ResponseUser> {
    const user = await this.userRepo.findOne({
      where: {
        email,
      },
      select: {
        id: true,
        email: true,
        password: true,
        userRole: true,
      },
    });
    if (!user) throw new BadRequestException(`Invalid email or password`);

    const hashedPassword = bcrypt.compareSync(password, user.password);

    if (!hashedPassword)
      throw new UnauthorizedException(`Invalid email or password`);

    return {
      id: user.id,
      email: user.email,
      userRole: user.userRole,
    };
  }
}
