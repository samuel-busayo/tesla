import { IsIn, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InitializeDepositDto {
  @ApiProperty({ description: 'Amount in integer minor units (e.g. 10000 = $100.00)', example: 50000 })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiProperty({ enum: ['USD', 'EUR', 'GBP', 'NGN'], default: 'USD' })
  @IsOptional()
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  currency?: 'USD' | 'EUR' | 'GBP' | 'NGN';

  @ApiProperty({ enum: ['SANDBOX', 'PAYSTACK', 'STRIPE', 'BANK_TRANSFER'], default: 'SANDBOX' })
  @IsOptional()
  @IsIn(['SANDBOX', 'PAYSTACK', 'STRIPE', 'BANK_TRANSFER'])
  provider?: 'SANDBOX' | 'PAYSTACK' | 'STRIPE' | 'BANK_TRANSFER';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}

