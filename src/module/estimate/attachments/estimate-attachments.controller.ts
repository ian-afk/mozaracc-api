import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../core/auth/types/authenticated-user.type';
import { FileUploadGuard } from '../../files/file-upload.guard';
import { FILE_UPLOAD_OPTIONS } from '../../files/upload-options';
import { streamDownload } from '../../files/file-download';
import { EstimateAttachmentsGuard } from './estimate-attachments.guard';
import { EstimateAttachmentsService } from './estimate-attachments.service';

const uploadPurposes = {
  CONTRACT: 'CONTRACT',
  TRANSACTION: 'TRANSACTION',
} as const;

@Controller('estimate/:estimateId/attachments')
@UseGuards(EstimateAttachmentsGuard)
export class EstimateAttachmentsController {
  constructor(private readonly attachments: EstimateAttachmentsService) {}

  @Get()
  list(@Param('estimateId', ParseUUIDPipe) estimateId: string) {
    return this.attachments.list(estimateId);
  }

  @Post()
  @UseGuards(FileUploadGuard)
  @UseInterceptors(FileInterceptor('file', FILE_UPLOAD_OPTIONS))
  upload(
    @Param('estimateId', ParseUUIDPipe) estimateId: string,
    @Req() request: Request & { user: AuthenticatedUser },
    @Query(
      'purpose',
      new DefaultValuePipe(uploadPurposes.CONTRACT),
      new ParseEnumPipe(uploadPurposes),
    )
    purpose: keyof typeof uploadPurposes,
    @UploadedFile() file?: Express.Multer.File,
    @Query('replaceFileId', new ParseUUIDPipe({ optional: true }))
    replaceFileId?: string,
  ) {
    return this.attachments.upload(
      estimateId,
      request.user.id,
      purpose,
      file,
      replaceFileId ? { fileId: replaceFileId } : undefined,
    );
  }

  @Get(':fileId/download')
  async download(
    @Param('estimateId', ParseUUIDPipe) estimateId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return streamDownload(
      await this.attachments.download(estimateId, fileId),
      request,
      response,
    );
  }
}
