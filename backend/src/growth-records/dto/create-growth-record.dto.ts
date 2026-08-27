import { PetStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { IsTimelineDate } from '../../timeline/dto/timeline-date.validator';
import {
  GROWTH_RECORD_TEMPLATE_KEYS,
  GROWTH_RECORD_TYPES,
} from '../growth-records.service';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const normalizeOptionalText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateGrowthRecordDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  petId!: string;

  @Transform(trim)
  @IsString()
  @IsIn(GROWTH_RECORD_TYPES)
  type!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @IsTimelineDate()
  recordDate!: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsTimelineDate()
  nextReminder?: string | null;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  location?: string | null;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @IsOptional()
  @IsBoolean()
  completed?: boolean;

  @IsEnum(PetStatus)
  status!: PetStatus;

  @Transform(trim)
  @IsOptional()
  @IsUUID('4')
  clientRequestId?: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @IsIn(GROWTH_RECORD_TEMPLATE_KEYS)
  templateKey?: string | null;
}
