import { Module } from '@nestjs/common';
import { ContractService } from './contract.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contract } from './entity/contract.entity';
import { Estimate } from '../estimate/entity/estimate.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Contract, Estimate])],
  providers: [ContractService],
})
export class ContractModule {}
