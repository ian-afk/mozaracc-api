import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FilesService, toFileResponse } from '../../files/files.service';
import { Estimate } from '../entity/estimate.entity';
import { EstimateAttachment } from './entity/estimate-attachment.entity';
import {
  ESTIMATE_FILE_POLICY,
  MAX_ESTIMATE_ATTACHMENTS,
  estimateUploadPolicy,
} from './estimate-attachment.policy';

@Injectable()
export class EstimateAttachmentsService {
  constructor(
    @InjectRepository(Estimate)
    private readonly estimates: Repository<Estimate>,
    @InjectRepository(EstimateAttachment)
    private readonly estimateAttch: Repository<EstimateAttachment>,
    private readonly files: FilesService,
    private readonly dataSource: DataSource,
  ) {}

  async list(estimateId: string) {
    const estimate = await this.requireEstimate(estimateId);
    const links = await this.estimateAttch.find({
      where: { estimateId },
      relations: { file: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return {
      message: 'Estimate attachments retrieved successfully',
      status: 'success',
      data: links.map((link) => ({
        ...toFileResponse(link.file),
        purpose: link.purpose,
        downloadUrl: `/api/estimate/${estimateId}/attachments/${link.fileId}/download`,
      })),
      uploadPolicy: estimateUploadPolicy(estimate.status, links.length),
    };
  }

  async upload(
    estimateId: string,
    actorId: string,
    purpose: EstimateAttachment['purpose'],
    file?: Express.Multer.File,
    replaceFileId?: string,
  ) {
    this.assertEditable(await this.requireEstimate(estimateId));
    const uploaded = await this.files.create(
      file,
      actorId,
      ESTIMATE_FILE_POLICY,
    );
    try {
      await this.dataSource.transaction(async (manager) => {
        const estimate = await manager.getRepository(Estimate).findOne({
          where: { id: estimateId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!estimate) throw new NotFoundException('Estimate not found');
        this.assertEditable(estimate);
        const attachments = manager.getRepository(EstimateAttachment);

        if (replaceFileId) {
          const result = await attachments.update(
            { estimateId, fileId: replaceFileId, purpose },
            { fileId: uploaded.fileId },
          );
          if (!result.affected) {
            throw new NotFoundException('Attachment to replace was not found');
          }
          return;
        }

        if (
          (await attachments.countBy({ estimateId })) >=
          MAX_ESTIMATE_ATTACHMENTS
        ) {
          throw new ConflictException(
            `An estimate can have at most ${MAX_ESTIMATE_ATTACHMENTS} attachments`,
          );
        }
        await attachments.save({
          estimateId,
          fileId: uploaded.fileId,
          purpose,
        });
      });
    } catch (error) {
      await this.files.discardUpload(uploaded.fileId, actorId);
      throw error;
    }
    return {
      message: replaceFileId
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

  private assertEditable(estimate: Estimate) {
    if (['APPROVED', 'CANCELLED'].includes(estimate.status.toUpperCase()))
      throw new ConflictException(
        'Attachments cannot be added to an approved or cancelled estimate',
      );
  }
}
