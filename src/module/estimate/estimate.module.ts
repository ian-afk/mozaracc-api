import { Module } from '@nestjs/common';
import { EstimateService } from './estimate.service';
import { EstimateController } from './estimate.controller';

@Module({
  imports: [],
  providers: [EstimateService],
  controllers: [EstimateController],
})
export class EstimateModule {}
