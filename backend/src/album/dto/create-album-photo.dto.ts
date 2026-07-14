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
import { IsTimelineDate } from '../../timeline/dto/timeline-date.validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const normalizeOptionalText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateAlbumPhotoDto {
  @IsTimelineDate()
  date!: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  note?: string | null;

  @IsEnum(PetStatus)
  status!: PetStatus;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  uploadedFileId!: string;

  @IsUUID('4')
  clientRequestId!: string;
}
