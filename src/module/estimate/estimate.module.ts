import { Module } from '@nestjs/common';
import { EstimateService } from './estimate.service';
import { EstimateController } from './estimate.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Estimate } from './entity/estimate.entity';
import { ContractModule } from '../contract/contract.module';
import { EstimateAttachmentsModule } from './attachments/estimate-attachments.module';
import { EstimatePdfService } from './pdf/estimate-pdf.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Estimate]),
    ContractModule,
    EstimateAttachmentsModule,
  ],
  providers: [EstimateService, EstimatePdfService],
  controllers: [EstimateController],
})
export class EstimateModule {}
