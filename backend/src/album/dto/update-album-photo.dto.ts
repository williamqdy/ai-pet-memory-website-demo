import { PetStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsTimelineDate } from '../../timeline/dto/timeline-date.validator';

const normalizeOptionalText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class UpdateAlbumPhotoDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsTimelineDate()
  date?: string;

  @Transform(normalizeOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  note?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(PetStatus)
  status?: PetStatus;
}
