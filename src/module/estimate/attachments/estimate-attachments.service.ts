import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { ContractService } from '../../contract/contract.service';
import { FilesService, toFileResponse } from '../../files/files.service';
import { Estimate } from '../entity/estimate.entity';
import { EstimateAttachment } from './entity/estimate-attachment.entity';
import {
  ESTIMATE_FILE_POLICY,
  estimateUploadPolicy,
} from './estimate-attachment.policy';

type UploadPurpose = Exclude<EstimateAttachment['purpose'], 'UNKNOWN'>;
type AttachmentReplacement = { fileId: string } | { byPurpose: true };

@Injectable()
export class EstimateAttachmentsService {
  constructor(
    @InjectRepository(Estimate)
    private readonly estimates: Repository<Estimate>,
    @InjectRepository(EstimateAttachment)
    private readonly estimateAttch: Repository<EstimateAttachment>,
    private readonly files: FilesService,
    private readonly dataSource: DataSource,
    private readonly contractService: ContractService,
  ) {}

  async list(estimateId: string) {
    const estimate = await this.requireEstimate(estimateId);
    const [links, hasContract] = await Promise.all([
      this.estimateAttch.find({
        where: { estimateId },
        relations: { file: true },
        order: { createdAt: 'ASC', id: 'ASC' },
      }),
      this.contractService.hasContractForEstimate(estimateId),
    ]);
    const uploadPolicy = estimateUploadPolicy(
      estimate.status,
      estimate.attachmentCounts,
    );
    return {
      message: 'Estimate attachments retrieved successfully',
      status: 'success',
      data: links.map((link) => ({
        ...toFileResponse(link.file),
        purpose: link.purpose,
        downloadUrl: `/api/estimate/${estimateId}/attachments/${link.fileId}/download`,
      })),
      uploadPolicy: {
        ...uploadPolicy,
        canUpload: uploadPolicy.canUpload && !hasContract,
      },
    };
  }

  async upload(
    estimateId: string,
    actorId: string,
    purpose: UploadPurpose,
    file?: Express.Multer.File,
    replacement?: AttachmentReplacement,
  ) {
    await this.assertEditable(await this.requireEstimate(estimateId));
    const uploaded = await this.files.create(
      file,
      actorId,
      ESTIMATE_FILE_POLICY,
    );
    let replaced: boolean;
    try {
      replaced = await this.dataSource.transaction(async (manager) => {
        const estimates = manager.getRepository(Estimate);
        const estimate = await estimates.findOne({
          where: { id: estimateId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!estimate) throw new NotFoundException('Estimate not found');
        await this.assertEditable(estimate, manager);
        const attachments = manager.getRepository(EstimateAttachment);
        const replaceFileId =
          replacement && 'fileId' in replacement
            ? replacement.fileId
            : undefined;
        const existing = await attachments.findOne({
          where: {
            estimateId,
            purpose,
            ...(replaceFileId ? { fileId: replaceFileId } : {}),
          },
          order: { createdAt: 'DESC', id: 'DESC' },
        });

        if (existing) {
          if (!replacement) {
            throw new ConflictException(
              `A ${purpose} attachment already exists. Replace the existing file.`,
            );
          }
          const result = await attachments.update(existing.id, {
            fileId: uploaded.fileId,
          });
          if (!result.affected) {
            throw new NotFoundException('Attachment to replace was not found');
          }
          return true;
        }

        if (replaceFileId) {
          throw new NotFoundException('Attachment to replace was not found');
        }
        await attachments.save({
          estimateId,
          fileId: uploaded.fileId,
          purpose,
        });
        await estimates.increment({ id: estimateId }, 'attachmentCounts', 1);
        return false;
      });
    } catch (error) {
      await this.files.discardUpload(uploaded.fileId, actorId);
      throw error;
    }
    return {
      message: replaced
        ? 'Estimate attachment replaced successfully'
        : 'Estimate attachment uploaded successfully',
      status: 'success',
      data: uploaded,
    };
  }

  async download(estimateId: string, fileId: string) {
    await this.requireEstimate(estimateId);
    const link = await this.estimateAttch.findOneBy({ estimateId, fileId });
    if (!link) throw new NotFoundException('Estimate attachment not found');
    return this.files.openForDownload(fileId);
  }

  private async requireEstimate(id: string) {
    const estimate = await this.estimates.findOneBy({ id });
    if (!estimate) throw new NotFoundException('Estimate not found');
    return estimate;
  }

  private async assertEditable(estimate: Estimate, manager?: EntityManager) {
    await this.contractService.assertNoContractForEstimate(
      estimate.id,
      manager,
    );
    if (['APPROVED', 'CANCELLED'].includes(estimate.status.toUpperCase()))
      throw new ConflictException(
        'Attachments cannot be added to an approved or cancelled estimate',
      );
  }
}
