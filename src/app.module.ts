import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

import { DatabaseModule } from './common/database/database.module';
import { ConfigModule } from '@nestjs/config';
import { EstimateModule } from './module/estimate/estimate.module';
import { UserModule } from './module/user/user.module';

import databaseConfig from './config/database.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    DatabaseModule,
    EstimateModule,
    UserModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
