import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Softwares } from '../enums/softwares.enum';

export class CreateEstimateDto {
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
  @Max(4294967295)
  noOfTransaction!: number;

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

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  status?: string;
}
