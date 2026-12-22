import {
  Body,
  Controller,
  Get,
  ParseEnumPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Public } from '../../core/auth/decorators/public-route.decorator';
import { RolesGuard } from '../../core/auth/guard/roles-auth.guard';
import { Role } from '../../core/auth/decorators/roles-user.decorator';
import { UserStatus } from './enums/user.enum';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('create')
  createUser(@Body() createUserDto: CreateUserDto) {
    const createdUser = this.userService.create(createUserDto);
    return createdUser;
  }

  @Public()
  @Post('signup')
  registerUser(@Body() createUserDto: CreateUserDto) {
    const createdUser = this.userService.register(createUserDto);
    return createdUser;
  }

  @UseGuards(RolesGuard)
  @Role('admin')
  @Get()
  async getAllUser(
    @Query('status', new ParseEnumPipe(UserStatus, { optional: true }))
    status?: UserStatus,
  ) {
    return await this.userService.findAll(status);
  }
}
