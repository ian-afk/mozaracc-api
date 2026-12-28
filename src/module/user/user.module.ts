import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entity/user.entity';
import { UserController } from './user.controller';
import { SignupRecaptchaService } from './signup-recaptcha.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UserService, SignupRecaptchaService],
  controllers: [UserController],
  exports: [UserService],
})
export class UserModule {}
