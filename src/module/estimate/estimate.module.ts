import { Module } from '@nestjs/common';
import { EstimateService } from './estimate.service';
import { EstimateController } from './estimate.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Estimate } from './entity/estimate.entity';
import { ContractModule } from '../contract/contract.module';

@Module({
  imports: [TypeOrmModule.forFeature([Estimate]), ContractModule],
  providers: [EstimateService],
  controllers: [EstimateController],
})
export class EstimateModule {}
