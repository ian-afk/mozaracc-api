import { Body, Controller, Post } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Public } from '../../core/auth/decorators/public-route.decorator';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('create')
  createUser(@Body() createUserDto: CreateUserDto) {
    const createdUser = this.userService.create(createUserDto);
    return createdUser;
  }

  @Public()
  @Post('register')
  registerUser(@Body() createUserDto: CreateUserDto) {
    const createdUser = this.userService.register(createUserDto);
    return createdUser;
  }
}
