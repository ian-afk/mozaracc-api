import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { EstimateService } from './estimate.service';
import { CreateEstimateDto } from './dto/create-estimate.dto';
import { UpdateEstimateDto } from './dto/update-estimate.dto';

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
  async approvedEstimate(
    @Param('id') id: string,
    @Body() approve: { checkoutlink: string; contractfile: string },
  ) {
    const estimate = await this.estimateService.approvedEstimate(
      id,
      approve.checkoutlink,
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
