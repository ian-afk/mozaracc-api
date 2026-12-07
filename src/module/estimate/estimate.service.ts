import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Estimate } from './entity/estimate.entity';
import { Repository } from 'typeorm';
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
    const estimates = await this.estimateRepo.find();
    return {
      message: 'Estimates Retrieve successfully',
      status: 'success',
      data: estimates,
    };
  }
  async findOne(id: string) {
    const estimate = await this.estimateRepo.findOneBy({ id });
    return {
      message: `Estimate Retrieve successfully ${id}`,
      status: 'success',
      data: estimate,
    };
  }

  async update(id: string, updateEstimateDto: UpdateEstimateDto) {
    const estimate = await this.estimateRepo.findOneBy({ id });

    if (!estimate) throw new Error(`Estimate not found`);

    const updateEstimate = await this.estimateRepo.update(id, {
      ...updateEstimateDto,
    });
    return {
      message: `Estimate updated successfully`,
      status: 'success',
      data: updateEstimate,
    };
  }
  async remove(id: string) {
    const estimate = await this.estimateRepo.findOneBy({ id });

    if (!estimate) throw new Error(`Estimate not found`);

    await this.estimateRepo.delete(id);
    return `Estimate ID ${id} deleted successfully`;
  }
}
