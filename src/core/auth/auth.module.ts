import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserModule } from '../../module/user/user.module';
import { PassportModule } from '@nestjs/passport';
import { LocalStrategy } from './strategy/local.strategy';
import { AuthController } from './auth.controller';
import { LoginAttemptLimiter } from './login/login-attempt-limiter';
import { LoginService } from './login/login.service';
import { LoginController } from './login/login.controller';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../module/user/entity/user.entity';
import { PendingSignup } from '../../module/user/entity/pending-signup.entity';
import { JwtStrategy } from './strategy/jwt.strategy';
import { RefreshToken } from './entity/refresh-token.entity';
import { LogoutService } from './logout/logout.service';
import { LogoutController } from './logout/logout.controller';

@Module({
  imports: [
    UserModule,
    PassportModule,
    TypeOrmModule.forFeature([User, RefreshToken, PendingSignup]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: parseInt(
            configService.getOrThrow<string>(
              'ACCESS_TOKEN_VALIDITY_DURATION_IN_SEC',
            ),
          ),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    AuthService,
    LocalStrategy,
    LoginAttemptLimiter,
    LoginService,
    JwtStrategy,
    LogoutService,
  ],
  controllers: [AuthController, LoginController, LogoutController],
})
export class AuthModule {}
