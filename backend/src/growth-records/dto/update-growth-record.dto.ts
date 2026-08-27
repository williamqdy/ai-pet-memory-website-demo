import { PetStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsTimelineDate } from '../../timeline/dto/timeline-date.validator';
import { GROWTH_RECORD_TYPES } from '../growth-records.service';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const normalizeOptionalText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class UpdateGrowthRecordDto {
  @Transform(trim)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsIn(GROWTH_RECORD_TYPES)
  type?: string;

  @Transform(trim)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title?: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsTimelineDate()
  recordDate?: string;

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

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  completed?: boolean;

  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(PetStatus)
  status?: PetStatus;

}
