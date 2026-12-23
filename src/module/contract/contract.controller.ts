import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ContractService } from './contract.service';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { RolesGuard } from '../../core/auth/guard/roles-auth.guard';
import { Role } from '../../core/auth/decorators/roles-user.decorator';
import type { AuthenticatedUser } from '../../core/auth/types/authenticated-user.type';

@Controller('contract')
export class ContractController {
  constructor(private readonly contractService: ContractService) {}

  @Role('admin')
  @UseGuards(RolesGuard)
  @Get()
  async findAll() {
    return await this.contractService.findAll();
  }

  @Get('my-contracts/')
  findAllByUser(@CurrentUser() user: AuthenticatedUser) {
    return this.contractService.findAllByUser(user.id);
  }

  @Get('my-contracts/:id')
  findMyContractById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.contractService.findMyContractById(id, user.id);
  }
}
