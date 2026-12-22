import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { User } from './entity/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UserStatus } from './enums/user.enum';
import { UpdateUserDto } from './dto/update-user.dto';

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

  async findAll(status?: UserStatus) {
    const users = await this.userRepo.find({
      where: status ? { status } : undefined,
    });
    return {
      message: 'Retrieve all users successfully',
      status: 'success',
      data: users,
    };
  }

  async findOneUser(id: string) {
    const user = await this.userRepo.findOne({
      where: { id, status: Not(UserStatus.DELETED) },
    });

    if (!user) throw new NotFoundException(`User not found`);
    return user;
  }
  async findOne(id: string) {
    const user = await this.findOneUser(id);
    return {
      message: 'User Retrieve successfully',
      status: 'success',
      data: user,
    };
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findOneUser(id);
    const updateUser = await this.userRepo.update(
      {
        id,
        status: Not(UserStatus.DELETED),
      },
      {
        ...updateUserDto,
      },
    );
    if (updateUser.affected === 0) {
      throw new NotFoundException(`User not found`);
    }

    return {
      message: 'User updated successfully',
      status: 'success',
      data: await this.findOneUser(id),
    };
  }

  async remove(id: string) {
    await this.findOneUser(id);

    await this.userRepo.delete(id);
    return `User deleted successfully`;
  }

  async register(createUserDto: CreateUserDto) {
    const { BadRequestException, ConflictException } =
      await import('@nestjs/common');
    const { email, name, companyName, password, confirmPassword } =
      createUserDto;

    if (password !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    const passwordLength = [...password].length;
    if (passwordLength < 10 || passwordLength > 20) {
      throw new BadRequestException(
        'Password must be 10 to 20 characters long.',
      );
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException(
        'Password is too long. Try a shorter password.',
      );
    }
    const existingUser = await this.userRepo.findOneBy({ email });
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const saltRounds = Number(
      this.configSerivce.getOrThrow('BCRYPT_SALT_ROUND'),
    );
    const newUser = this.userRepo.create({
      email,
      name,
      companyName,
      password: await bcrypt.hash(password, saltRounds),
      userRole: 'client',
    });

    const user = await this.userRepo.save(newUser);

    return {
      message: 'User registered successfully',
      status: 'success',
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        companyName: user.companyName,
        userRole: user.userRole,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }
}
