import {
  IsBoolean,
  IsDateString,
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

export class UpsertProductDto {
  @ApiProperty({ example: 'solar-grid-income-fund' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  slug: string;

  @ApiProperty({ example: 'Solar Grid Income Fund' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  name: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  description: string;

  @ApiProperty({ example: 'Clean Energy' })
  @IsString()
  @MaxLength(60)
  category: string;

  @ApiProperty({ enum: ['USD', 'EUR', 'GBP', 'NGN'], default: 'USD' })
  @IsOptional()
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  currency?: 'USD' | 'EUR' | 'GBP' | 'NGN';

  @ApiProperty({ description: 'Minimum amount in minor units', example: 10000 })
  @IsInt()
  @IsPositive()
  minAmount: number;

  @ApiProperty({ required: false, description: 'Maximum amount in minor units' })
  @IsOptional()
  @IsInt()
  @IsPositive()
  maxAmount?: number | null;

  @ApiProperty({ example: 90 })
  @IsInt()
  @Min(7)
  @Max(3650)
  durationDays: number;

  @ApiProperty({ example: 8.5 })
  @IsNumber()
  @Min(0.1)
  @Max(100)
  returnRate: number;

  @ApiProperty({ enum: ['FIXED', 'VARIABLE', 'RANGE'] })
  @IsIn(['FIXED', 'VARIABLE', 'RANGE'])
  returnType: 'FIXED' | 'VARIABLE' | 'RANGE';

  @ApiProperty({ enum: ['MATURITY', 'MONTHLY', 'QUARTERLY'] })
  @IsIn(['MATURITY', 'MONTHLY', 'QUARTERLY'])
  returnFrequency: 'MATURITY' | 'MONTHLY' | 'QUARTERLY';

  @ApiProperty({ enum: ['LOW', 'MEDIUM', 'HIGH'] })
  @IsIn(['LOW', 'MEDIUM', 'HIGH'])
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';

  @ApiProperty({ required: false, default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED'])
  status?: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @IsPositive()
  totalSlots?: number | null;

  @ApiProperty({ required: false, default: 0.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(25)
  feeRate?: number;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  allowEarlyExit?: boolean;

  @ApiProperty({ required: false, default: 200 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  earlyExitPenaltyBps?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  subscriptionOpenAt?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  subscriptionCloseAt?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  termsTitle?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  termsContent?: string;
}

