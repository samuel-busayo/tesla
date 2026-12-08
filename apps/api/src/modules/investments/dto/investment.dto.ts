import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateInvestmentDto {
  @ApiProperty()
  @IsUUID()
  productId: string;

  @ApiProperty({ description: 'Subscription principal in integer minor units', example: 100000 })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiProperty({ default: true })
  @IsBoolean()
  acceptTerms: boolean;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  autoReinvest?: boolean;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  acknowledgeRiskMismatch?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}

export class ToggleAutoReinvestDto {
  @IsBoolean()
  autoReinvest: boolean;
}

export class CreateRecurringPlanDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @IsPositive()
  amount: number;

  @IsIn(['WEEKLY', 'BIWEEKLY', 'MONTHLY'])
  frequency: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
}

export class UpdateRecurringPlanDto {
  @IsIn(['ACTIVE', 'PAUSED', 'CANCELLED'])
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
}

