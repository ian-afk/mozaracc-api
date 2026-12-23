import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Contract } from './entity/contract.entity';
import { EntityManager, Repository } from 'typeorm';
import { CreateContractDto } from './dto/create-contract.dto';
import { FilesService } from '../files/files.service';

@Injectable()
export class ContractService {
  constructor(
    @InjectRepository(Contract) private contractRepo: Repository<Contract>,
    private readonly files: FilesService,
  ) {}
  async create(createContractDto: CreateContractDto, manager?: EntityManager) {
    const contractRepo = manager?.getRepository(Contract) ?? this.contractRepo;
    const newContract = contractRepo.create({
      estimateId: createContractDto.estimateId,
      clientId: createContractDto.clientId,
      issuedDocumentKey: createContractDto.issuedDocumentKey,
    });

    const contract = await contractRepo.save(newContract);

    return {
      message: 'Created Contract successfully',
      status: 'success',
      data: contract,
    };
  }
  async findAll() {
    const contracts = await this.contractRepo
      .createQueryBuilder('contract')
      .leftJoinAndSelect('contract.estimate', 'estimate')
      .leftJoin('contract.client', 'client')
      .addSelect(['client.name', 'client.companyName'])
      .getMany();
    return {
      message: 'Contract Retrieve successfully',
      status: 'success',
      data: contracts,
    };
  }

  async findAllByUser(userId: string) {
    const contracts = await this.contractRepo.find({
      where: { clientId: userId },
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

  async findMyContractById(id: string, userId: string) {
    const contract = await this.findOwnedContract(id, userId);

    return {
      message: `Contract Retrieve successfully ${id}`,
      status: 'success',
      data: contract,
    };
  }

  async downloadMyIssuedDocument(id: string, userId: string) {
    const contract = await this.findOwnedContract(id, userId);
    if (!contract.issuedDocumentKey) {
      throw new NotFoundException('Issued contract document not found');
    }

    return this.files.openForDownload(contract.issuedDocumentKey);
  }

  hasContractForEstimate(estimateId: string, manager?: EntityManager) {
    const contractRepo = manager?.getRepository(Contract) ?? this.contractRepo;
    return contractRepo.existsBy({ estimateId });
  }

  async assertNoContractForEstimate(
    estimateId: string,
    manager?: EntityManager,
  ) {
    if (await this.hasContractForEstimate(estimateId, manager)) {
      throw new ConflictException('Estimate already has an existing contract');
    }
  }
  async update() {}
  async delete() {}

  private async findOwnedContract(id: string, userId: string) {
    const contract = await this.findOneContract(id);
    if (contract.clientId !== userId) {
      throw new ForbiddenException('You do not have access to this contract');
    }

    return contract;
  }
}
