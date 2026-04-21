import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class DispatchDto {
  @IsString()
  @MaxLength(64)
  feedbackId!: string;

  @IsString()
  @MaxLength(120)
  appKey!: string;

  @IsString()
  @MaxLength(2048)
  pageUrl!: string;

  @IsString()
  @MaxLength(8000)
  comment!: string;

  @IsObject()
  element!: Record<string, unknown>;

  @IsString()
  @MaxLength(120)
  createdBy!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  approvedBy?: string;
}
