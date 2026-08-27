import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { GROWTH_RECORD_TEMPLATE_KEYS } from '../growth-records.service';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class HandleGrowthRecordExampleDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  petId!: string;

  @Transform(trim)
  @IsString()
  @IsIn(GROWTH_RECORD_TEMPLATE_KEYS)
  templateKey!: string;
}
