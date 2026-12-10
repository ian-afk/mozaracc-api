import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Estimate } from './entity/estimate.entity';
import { Not, Repository } from 'typeorm';
import { CreateEstimateDto } from './dto/create-estimate.dto';
import { UpdateEstimateDto } from './dto/update-estimate.dto';

@Injectable()
export class EstimateService {
  constructor(
    @InjectRepository(Estimate) private estimateRepo: Repository<Estimate>,
  ) {}
  async create(createEstimateDto: CreateEstimateDto) {
    const newEstimate = this.estimateRepo.create({
      name: createEstimateDto.name,
      industry: createEstimateDto.industry,
      software: createEstimateDto.software,
      noOfTransaction: createEstimateDto.noOfTransaction,
      attachments: createEstimateDto.attachments,
      price: createEstimateDto.price,
    });
    const estimate = await this.estimateRepo.save(newEstimate);
    return {
      message: 'Created Estimate Successfully',
      status: 'success',
      data: estimate,
    };
  }
  async findAll() {
    const estimates = await this.estimateRepo.find({
      where: {
        status: Not('APPROVED'),
      },
    });
    return {
      message: 'Estimates Retrieve successfully',
      status: 'success',
      data: estimates,
    };
  }
  async findOneEstimate(id: string) {
    const estimate = await this.estimateRepo.findOne({
      where: { id, status: Not('APPROVED') },
    });

    if (!estimate) throw new NotFoundException(`Estimate not found`);
    return estimate;
  }

  async findOne(id: string) {
    const estimate = await this.findOneEstimate(id);
    return {
      message: `Estimate Retrieve successfully ${id}`,
      status: 'success',
      data: estimate,
    };
  }

  async update(id: string, updateEstimateDto: UpdateEstimateDto) {
    await this.findOneEstimate(id);

    const updateEstimate = await this.estimateRepo.update(id, {
      ...updateEstimateDto,
      status: 'EDITED',
    });

    return {
      message: `Estimate updated successfully`,
      status: 'success',
      data: updateEstimate,
    };
  }

  async remove(id: string) {
    await this.findOneEstimate(id);

    await this.estimateRepo.delete(id);
    return `Estimate ID ${id} deleted successfully`;
  }

  async cancelEstimate(id: string) {
    const estimate = await this.findOneEstimate(id);

    const updatedEstimate = await this.estimateRepo.save(estimate);

    return {
      message: 'Estimate cancelled successfully',
      status: 'success',
      data: updatedEstimate,
    };
  }

  async approvedEstimate(id: string) {
    const estimate = await this.findOneEstimate(id);

    const status = estimate.status.toLowerCase();
    if (status === 'cancelled') {
      throw new Error(`Cannot approved cancelled estimate`);
    }
    await this.estimateRepo.update(id, {
      status: 'APPROVED',
    });

    return {
      message: 'Contract successfully sent to client',
      status: 'success',
    };
  }
}
