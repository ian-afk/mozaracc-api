import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContractModule } from '../../contract/contract.module';
import { FilesModule } from '../../files/files.module';
import { Estimate } from '../entity/estimate.entity';
import { EstimateAttachment } from './entity/estimate-attachment.entity';
import { EstimateAttachmentsController } from './estimate-attachments.controller';
import { EstimateAttachmentsService } from './estimate-attachments.service';
import { EstimateAttachmentsGuard } from './estimate-attachments.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Estimate, EstimateAttachment]),
    ContractModule,
    FilesModule,
  ],
  controllers: [EstimateAttachmentsController],
  providers: [EstimateAttachmentsService, EstimateAttachmentsGuard],
  exports: [EstimateAttachmentsService],
})
export class EstimateAttachmentsModule {}
