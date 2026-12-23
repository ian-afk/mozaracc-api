import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { EstimateService } from './estimate.service';
import { CreateEstimateDto } from './dto/create-estimate.dto';
import { UpdateEstimateDto } from './dto/update-estimate.dto';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../core/auth/types/authenticated-user.type';
import { FileInterceptor } from '@nestjs/platform-express';
import { FILE_UPLOAD_OPTIONS } from '../files/upload-options';
import { EstimatePdfService } from './pdf/estimate-pdf.service';
import { Role } from '../../core/auth/decorators/roles-user.decorator';
import { RolesGuard } from '../../core/auth/guard/roles-auth.guard';

@Role('admin')
@UseGuards(RolesGuard)
@Controller('estimate')
export class EstimateController {
  constructor(
    private readonly estimateService: EstimateService,
    private readonly estimatePdfService: EstimatePdfService,
  ) {}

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
  findById(
    @Param('id') id: string,
    @Query('includeApproved') includeApproved?: string,
  ) {
    const getEstimate = this.estimateService.findOne(id, {
      includeApproved: includeApproved === 'true',
    });
    return getEstimate;
  }

  @Get(':id/pdf')
  @Header('Cache-Control', 'private, no-store')
  async viewPdf(@Param('id', ParseUUIDPipe) id: string) {
    const estimate = await this.estimateService.findOneEstimate(id, {
      includeApproved: true,
    });
    const pdf = await this.estimatePdfService.generate(estimate);
    const filename =
      estimate.estimateNo.replace(/[^a-zA-Z0-9_-]+/g, '-') ||
      'Service-Estimate';

    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: `inline; filename="${filename}.pdf"`,
      length: pdf.length,
    });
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
        fields: 2,
      },
    }),
  )
  async approvedEstimate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() approve: { checkoutlink: string; clientId: string },
    @UploadedFile()
    file: Express.Multer.File | undefined,
  ) {
    const estimate = await this.estimateService.approvedEstimate(
      id,
      approve.checkoutlink,
      file,
      user,
      approve.clientId,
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
