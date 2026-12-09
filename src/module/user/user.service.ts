import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entity/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly configSerivce: ConfigService,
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
      data: user,
    };
  }
  findAll() {}
  findOne() {}
  update() {}
  remove() {}
}
