import { PetStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { IsTimelineDate } from './timeline-date.validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const normalizeOptionalText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateTimelineEventDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  title!: string;

  @IsTimelineDate()
  date!: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string | null;

  @IsEnum(PetStatus)
  status!: PetStatus;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  uploadedFileId?: string;

  @IsUUID('4')
  clientRequestId!: string;
}
