import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ContractService } from './contract.service';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { RolesGuard } from '../../core/auth/guard/roles-auth.guard';
import { Role } from '../../core/auth/decorators/roles-user.decorator';
import type { AuthenticatedUser } from '../../core/auth/types/authenticated-user.type';
import { streamDownload } from '../files/file-download';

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

  @Role('client')
  @UseGuards(RolesGuard)
  @Get('my-contracts/:id/issued-document/download')
  async downloadMyIssuedDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.contractService.downloadMyIssuedDocument(
      id,
      user.id,
    );
    return streamDownload(file, request, response);
  }
}
