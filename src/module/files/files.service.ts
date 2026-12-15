import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { Repository } from 'typeorm';
import { StoredFile } from './entities/stored-file.entity';
import { FILE_STORAGE } from './storage/file-storage';
import type { FileStorage } from './storage/file-storage';
import { UploadValidationPipe } from './pipe/upload-validation.pipe';
import type { FileUploadPolicy } from './file-upload-policy';

export const toFileResponse = (file: StoredFile) => ({
  fileId: file.id,
  originalName: file.originalName,
  mimeType: file.mimeType,
  size: file.size,
  createdAt: file.createdAt,
  source: file.source,
});

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    @InjectRepository(StoredFile)
    private readonly storedFile: Repository<StoredFile>,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
    private readonly validation: UploadValidationPipe,
  ) {}

  async create(
    file: Express.Multer.File | undefined,
    actorId: string,
    policy?: FileUploadPolicy,
  ) {
    const valid = await this.validation.transform(file);
    if (policy && !policy.allowedMimeTypes.includes(valid.mimetype)) {
      throw new BadRequestException(policy.unsupportedTypeMessage);
    }
    let key: string;
    try {
      key = await this.storage.put(valid.buffer);
    } catch {
      throw new ServiceUnavailableException('File storage is unavailable');
    }
    try {
      const record = this.storedFile.create({
        storageKey: key,
        originalName: valid.originalname,
        mimeType: valid.mimetype,
        size: valid.buffer.length,
        sha256: createHash('sha256').update(valid.buffer).digest('hex'),
        uploadedById: actorId,
        source: 'PORTAL',
      });
      return toFileResponse(await this.storedFile.save(record));
    } catch (error) {
      await this.removeBytes(key);
      throw error;
    }
  }

  async openForDownload(id: string) {
    const record = await this.storedFile.findOneBy({ id });
    if (!record) throw new NotFoundException('File not found');
    return this.open(record);
  }

  async discardUpload(id: string, actorId: string): Promise<void> {
    try {
      const record = await this.storedFile.findOneBy({
        id,
        uploadedById: actorId,
      });
      if (!record) return;
      await this.storedFile.delete({ id, uploadedById: actorId });
      await this.removeBytes(record.storageKey);
    } catch {
      this.logger.error(
        'Upload compensation failed; metadata retained for reconciliation',
      );
      return;
    }
  }

  private async removeBytes(key: string) {
    try {
      await this.storage.remove(key);
    } catch {
      this.logger.error(
        'File cleanup failed; reconcile unreferenced storage objects',
      );
    }
  }

  private async open(record: StoredFile) {
    try {
      const opened = await this.storage.openRead(record.storageKey);
      return {
        ...opened,
        mimeType: record.mimeType,
        filename: record.originalName,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT')
        throw new NotFoundException('File content not found');
      throw new ServiceUnavailableException('File storage is unavailable');
    }
  }
}
