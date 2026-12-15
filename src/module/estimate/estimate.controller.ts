import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { EstimateService } from './estimate.service';
import { CreateEstimateDto } from './dto/create-estimate.dto';
import { UpdateEstimateDto } from './dto/update-estimate.dto';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../core/auth/types/authenticated-user.type';
import { FileInterceptor } from '@nestjs/platform-express';
import { FILE_UPLOAD_OPTIONS } from '../files/upload-options';

@Controller('estimate')
export class EstimateController {
  constructor(private readonly estimateService: EstimateService) {}

  async getAllEstimate() {}
  @Post('create')
  createEstimate(@Body() createEstimateDto: CreateEstimateDto) {
    const createdEstimate = this.estimateService.create(createEstimateDto);
    return createdEstimate;
  }

  @Get()
  findAll() {
    return this.estimateService.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    const getEstimate = this.estimateService.findOne(id);
    return getEstimate;
  }

  @Patch(':id/cancel')
  async cancelEstimate(@Param('id') id: string) {
    const estimate = await this.estimateService.cancelEstimate(id);
    return estimate;
  }

  @Patch(':id/approved')
  @UseInterceptors(
    FileInterceptor('file', {
      ...FILE_UPLOAD_OPTIONS,
      limits: {
        ...FILE_UPLOAD_OPTIONS.limits,
        fields: 1,
      },
    }),
  )
  async approvedEstimate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() approve: { checkoutlink: string; contractfile: string },
    @UploadedFile()
    file: Express.Multer.File,
  ) {
    const estimate = await this.estimateService.approvedEstimate(
      id,
      approve.checkoutlink,
      file,
      user,
    );

    return estimate;
  }

  @Patch(':id')
  async updateEstimate(
    @Param('id') id: string,
    @Body() updateEstimateDto: UpdateEstimateDto,
  ) {
    const updateEstimate = await this.estimateService.update(id, {
      ...updateEstimateDto,
    });
    return updateEstimate;
  }

  @Delete(':id')
  async deleteEstimate(@Param('id') id: string) {
    const deleteEstimate = await this.estimateService.remove(id);
    return `${deleteEstimate}`;
  }
}
