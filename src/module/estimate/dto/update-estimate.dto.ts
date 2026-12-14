import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { Softwares } from '../enums/softwares.enum';
import { CreateEstimateDto } from './create-estimate.dto';
import { PartialType } from '@nestjs/mapped-types';

export class UpdateEstimateDto extends PartialType(CreateEstimateDto) {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  industry!: string;

  @IsEnum(Softwares)
  software!: Softwares;

  @IsInt()
  @Min(0)
  @IsOptional()
  noOfTransaction?: number;

  @IsOptional()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  checkoutLink?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  attachments?: string[] | null;

  @IsString()
  @Matches(/^\d{1,10}(\.\d{1,2})?$/, {
    message:
      'price must be a non-negative decimal string with up to 10 integer digits and 2 decimal places',
  })
  price!: string;
}
