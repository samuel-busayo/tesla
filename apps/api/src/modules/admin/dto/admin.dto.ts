import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED', 'BANNED', 'CLOSED'])
  status: 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'CLOSED';

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class AssignRoleDto {
  @IsIn(['SUPER_ADMIN', 'ADMIN', 'COMPLIANCE', 'SUPPORT', 'INVESTOR'])
  roleName: string;
}

export class ApproveKycDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2)
  tier?: number;
}

export class RejectKycDto {
  @IsString()
  @MinLength(4)
  @MaxLength(500)
  reason: string;
}

export class RejectWithdrawalDto {
  @IsString()
  @MinLength(4)
  @MaxLength(500)
  reason: string;
}

export class UpdateSettingDto {
  @ApiProperty()
  value: unknown;
}

export class UpdateFxRateDto {
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  baseCurrency: string;

  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  quoteCurrency: string;

  @IsNumber()
  @IsPositive()
  rate: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  spreadBps?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpsertNewsDto {
  @IsString() @MinLength(3) @MaxLength(120) slug: string;
  @IsString() @MinLength(4) @MaxLength(200) title: string;
  @IsOptional() @IsString() @MaxLength(500) excerpt?: string;
  @IsString() @MinLength(10) content: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() imageKey?: string;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

export class UpdateProductStatusDto {
  @IsIn(['DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED'])
  status: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}

