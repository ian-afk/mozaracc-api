import { Module } from '@nestjs/common';
import { LocalFileStorageService } from './local-file-storage.service';

import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoredFile } from './entities/stored-file.entity';
import { FILE_STORAGE } from './storage/file-storage';

@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([StoredFile])],
  providers: [
    LocalFileStorageService,
    { provide: FILE_STORAGE, useExisting: LocalFileStorageService },
  ],
  controllers: [],
  exports: [],
})
export class FilesModule {}
