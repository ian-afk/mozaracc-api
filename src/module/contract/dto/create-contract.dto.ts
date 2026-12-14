import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateContractDto {
  @IsUUID()
  @IsNotEmpty()
  estimateId!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  issuedDocumentKey?: string | null;
}
