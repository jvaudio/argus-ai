import { Type } from 'class-transformer';
import { IsNumber, IsObject, IsString, MaxLength, Min } from 'class-validator';

export class CreateFeedbackDto {
  @IsString()
  @MaxLength(120)
  appKey!: string;

  @IsString()
  @MaxLength(2048)
  pageUrl!: string;

  @IsNumber()
  @Min(0)
  markerXPercent!: number;

  @IsNumber()
  markerY!: number;

  @IsString()
  @MaxLength(8000)
  comment!: string;

  @IsObject()
  @Type(() => Object)
  element!: Record<string, unknown>;
}
