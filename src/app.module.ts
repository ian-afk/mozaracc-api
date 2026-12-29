import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

import { DatabaseModule } from './common/database/database.module';
import { ConfigModule } from '@nestjs/config';
import { EstimateModule } from './module/estimate/estimate.module';
import { UserModule } from './module/user/user.module';
import { AuthModule } from './core/auth/auth.module';

import databaseConfig from './config/database.config';
import { APP_GUARD } from '@nestjs/core';
import { minutes, ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard } from './core/auth/guard/jwt-auth.guard';
import { ContractModule } from './module/contract/contract.module';
import { FilesModule } from './module/files/files.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    ThrottlerModule.forRoot([{ ttl: minutes(1), limit: 10, blockDuration: 0 }]),
    DatabaseModule,
    EstimateModule,
    UserModule,
    AuthModule,
    ContractModule,
    FilesModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
