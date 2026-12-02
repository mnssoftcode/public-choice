import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { ProposalType } from '../../generated/prisma/enums.js';

export class CreateProposalDto {
  @IsEnum(ProposalType)
  type!: ProposalType;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsUUID()
  targetCategoryId?: string;
}
