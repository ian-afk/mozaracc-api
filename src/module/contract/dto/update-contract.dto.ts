import { PartialType } from '@nestjs/mapped-types';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { contractStatus } from '../enums/contract-status.enum';
import { CreateContractDto } from './create-contract.dto';

export class UpdateContractDto extends PartialType(CreateContractDto) {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  signedDocumentKey?: string | null;

  @IsOptional()
  @IsEnum(contractStatus)
  status?: contractStatus;
}
