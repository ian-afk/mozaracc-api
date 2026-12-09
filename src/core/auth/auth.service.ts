import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../module/user/entity/user.entity';
import { Repository } from 'typeorm';

import * as bcrypt from 'bcrypt';
import { ResponseUser } from './types/response-user.type';
import { AuthenticatedUser } from './types/authenticated-user.type';
import { JwtService } from '@nestjs/jwt';
import { AccessTokenPayload } from './types/accesstoken-payload.type';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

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

  async authMe(user: AuthenticatedUser, token: string) {
    const verifyToken = this.jwtService.verify<AccessTokenPayload>(token);
    if (!verifyToken)
      throw new UnauthorizedException(`You're not authorized please login`);

    const userDetail = await this.userRepo.findOneBy({ id: user.id });

    if (!userDetail) throw new NotFoundException('User not found');

    return {
      message: 'You are authenticated',
      status: 'success',
      authenticated: true,
      ...verifyToken,
    };
  }
}
