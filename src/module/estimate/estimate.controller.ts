import { Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';

import { EstimateService } from './estimate.service';

@Controller('estimate')
export class EstimateController {
  constructor(private readonly estimateService: EstimateService) {}

  async getAllEstimate() {}
  @Post('create')
  createEstimate() {
    const createdEstimate = this.estimateService.create();
    return createdEstimate;
  }

  @Get()
  findAll() {
    return this.estimateService.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    const getEstimate = this.estimateService.findOne();
    return `${getEstimate} ${id}`;
  }

  @Patch(':id')
  updateEstimate(@Param('id') id: string) {
    const updateEstimate = this.estimateService.update();
    return `${updateEstimate} ${id}`;
  }

  @Delete(':id')
  deleteEstimate(@Param('id') id: string) {
    const deleteEstimate = this.estimateService.delete();
    return `${deleteEstimate} ${id}`;
  }
}
