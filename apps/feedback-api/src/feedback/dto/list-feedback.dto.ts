import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class ListFeedbackDto {
  @IsString()
  @MaxLength(120)
  appKey!: string;

  @IsString()
  @MaxLength(2048)
  pageUrl!: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  includeResolved?: boolean;
}
