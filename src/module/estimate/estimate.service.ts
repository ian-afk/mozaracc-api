import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Estimate } from './entity/estimate.entity';
import { EntityManager, In, Not, Repository } from 'typeorm';
import { isUUID } from 'class-validator';
import { CreateEstimateDto } from './dto/create-estimate.dto';
import { UpdateEstimateDto } from './dto/update-estimate.dto';
import { ContractService } from '../contract/contract.service';
import { User } from '../user/entity/user.entity';
import { UserStatus } from '../user/enums/user.enum';

import { EstimateAttachmentsService } from './attachments/estimate-attachments.service';
import { AuthenticatedUser } from '../../core/auth/types/authenticated-user.type';

@Injectable()
export class EstimateService {
  constructor(
    @InjectRepository(Estimate) private estimateRepo: Repository<Estimate>,
    private readonly contractService: ContractService,
    private readonly estimateAttch: EstimateAttachmentsService,
  ) {}
  async create(createEstimateDto: CreateEstimateDto) {
    const newEstimate = this.estimateRepo.create({
      name: createEstimateDto.name,
      industry: createEstimateDto.industry,
      software: createEstimateDto.software,
      noOfTransaction: createEstimateDto.noOfTransaction,
      price: createEstimateDto.price,
      coreServices: createEstimateDto.coreServices,
      reportsNeeded: createEstimateDto.reportsNeeded,
      cfoServices: createEstimateDto.cfoServices,
      clientAnnualRev: createEstimateDto.clientAnnualRev,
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
  async findOneEstimate(id: string, { includeApproved = false } = {}) {
    const estimate = await this.estimateRepo.findOne({
      where: includeApproved ? { id } : { id, status: Not('APPROVED') },
    });

    if (!estimate) throw new NotFoundException(`Estimate not found`);
    return estimate;
  }

  async findOne(id: string, { includeApproved = false } = {}) {
    const estimate = await this.findOneEstimate(id, { includeApproved });
    const attachment = await this.estimateAttch.list(id);
    return {
      message: `Estimate Retrieve successfully ${id}`,
      status: 'success',
      data: { ...estimate, attachment: attachment.data },
    };
  }

  async update(id: string, updateEstimateDto: UpdateEstimateDto) {
    return this.estimateRepo.manager.transaction(async (manager) => {
      await this.requireUnlockedEstimate(id, manager);

      const updateEstimate = await manager.update(
        Estimate,
        { id, status: Not(In(['APPROVED', 'CANCELLED'])) },
        { ...updateEstimateDto, status: 'EDITED' },
      );
      if (updateEstimate.affected === 0) {
        throw new NotFoundException(`Estimate ${id} not found`);
      }

      return {
        message: 'Estimate updated successfully',
        status: 'success',
        data: await manager.findOneByOrFail(Estimate, { id }),
      };
    });
  }

  async remove(id: string) {
    return this.estimateRepo.manager.transaction(async (manager) => {
      const estimate = await this.requireUnlockedEstimate(id, manager);
      if (estimate.status.toUpperCase() === 'APPROVED') {
        throw new NotFoundException('Estimate not found');
      }

      await manager.delete(Estimate, id);
      return `Estimate ID ${id} deleted successfully`;
    });
  }

  async cancelEstimate(id: string) {
    return this.estimateRepo.manager.transaction(async (manager) => {
      await this.requireUnlockedEstimate(id, manager);
      const result = await manager.update(
        Estimate,
        { id, status: Not('APPROVED') },
        { status: 'CANCELLED' },
      );
      if (result.affected === 0) {
        throw new NotFoundException('Estimate not found');
      }

      return {
        message: 'Estimate cancelled successfully',
        status: 'success',
        data: await manager.findOneByOrFail(Estimate, { id }),
      };
    });
  }

  async approvedEstimate(
    id: string,
    checkoutlink: string,
    file: Express.Multer.File | undefined,
    user: AuthenticatedUser,
    clientId: string,
  ) {
    const estimate = await this.findOne(id);

    await this.contractService.assertNoContractForEstimate(id);

    const status = estimate.data.status.toLowerCase();
    if (status === 'cancelled') {
      throw new BadRequestException(`Cannot approved cancelled estimate`);
    }

    if (checkoutlink === null || checkoutlink === '')
      throw new BadRequestException(`Checkout link is required`);

    if (!isUUID(clientId)) {
      throw new BadRequestException('Select a client before sending.');
    }
    const client = await this.estimateRepo.manager.findOneBy(User, {
      id: clientId,
      userRole: 'client',
      status: UserStatus.ACTIVE,
    });
    if (!client) {
      throw new BadRequestException('Select an active client before sending.');
    }

    let issuedDocumentKey = estimate.data.attachment.find(
      (attachment) => attachment.purpose === 'CONTRACT',
    )?.fileId;

    if (file) {
      const uploadedContract = await this.estimateAttch.upload(
        id,
        user.id,
        'CONTRACT',
        file,
        { byPurpose: true },
      );
      issuedDocumentKey = uploadedContract.data.fileId;
    }

    if (!issuedDocumentKey) {
      throw new BadRequestException('Contract is required');
    }

    await this.estimateRepo.manager.transaction(async (manager) => {
      const update = await manager.update(
        Estimate,
        { id, status: Not(In(['APPROVED', 'CANCELLED'])) },
        { status: 'APPROVED', checkoutLink: checkoutlink },
      );
      if (update.affected === 0) {
        throw new ConflictException(
          'Estimate is no longer available for approval',
        );
      }

      await this.contractService.assertNoContractForEstimate(id, manager);
      await this.contractService.create(
        {
          estimateId: estimate.data.id,
          clientId: client.id,
          issuedDocumentKey,
        },
        manager,
      );
    });
    return {
      message: 'Contract successfully sent to client',
      status: 'success',
    };
  }

  private async requireUnlockedEstimate(id: string, manager: EntityManager) {
    const estimate = await manager.findOne(Estimate, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!estimate) throw new NotFoundException('Estimate not found');

    await this.contractService.assertNoContractForEstimate(id, manager);
    return estimate;
  }
}
