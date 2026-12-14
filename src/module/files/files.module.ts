import { Module } from '@nestjs/common';
import { LocalFileStorageService } from './local-file-storage.service';
import { FilesService } from './files.service';
import { UploadValidationPipe } from './pipe/upload-validation.pipe';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoredFile } from './entities/stored-file.entity';
import { FILE_STORAGE } from './storage/file-storage';
import { FileUploadGuard } from './file-upload.guard';

@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([StoredFile])],
  providers: [
    LocalFileStorageService,
    { provide: FILE_STORAGE, useExisting: LocalFileStorageService },
    FilesService,
    UploadValidationPipe,
    FileUploadGuard,
  ],
  exports: [FilesService, FileUploadGuard],
})
export class FilesModule {}
