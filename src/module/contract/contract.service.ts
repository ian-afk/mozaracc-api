import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Contract } from './entity/contract.entity';
import { Repository } from 'typeorm';
import { CreateContractDto } from './dto/create-contract.dto';

@Injectable()
export class ContractService {
  constructor(
    @InjectRepository(Contract) private contractRepo: Repository<Contract>,
  ) {}
  async create(createContractDto: CreateContractDto) {
    const newContract = this.contractRepo.create({
      estimateId: createContractDto.estimateId,
      issuedDocumentKey: createContractDto.issuedDocumentKey,
    });

    const contract = await this.contractRepo.save(newContract);

    return {
      message: 'Created Contract successfully',
      status: 'success',
      data: contract,
    };
  }
  async findAll() {
    const contracts = await this.contractRepo.find({
      relations: {
        estimate: true,
      },
    });
    return {
      message: 'Contract Retrieve successfully',
      status: 'success',
      data: contracts,
    };
  }
  async findOneContract(id: string) {
    const contract = await this.contractRepo.findOneBy({ id });
    if (!contract) throw new NotFoundException(`Contract not found`);

    return contract;
  }
  async findOne(id: string) {
    const contract = await this.findOneContract(id);
    return {
      message: `Contract Retrieve successfully ${id}`,
      status: 'success',
      data: contract,
    };
  }

  async findOneContractEstimate(id: string) {
    const contract = await this.contractRepo.findOneBy({
      estimateId: id,
    });

    if (contract)
      throw new ConflictException('Estimate already have existing contract');

    return contract;
  }
  async update() {}
  async delete() {}
}
