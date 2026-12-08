import { IsIn, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ConvertCurrencyDto {
  @ApiProperty({ enum: ['USD', 'EUR', 'GBP', 'NGN'] })
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  fromCurrency: 'USD' | 'EUR' | 'GBP' | 'NGN';

  @ApiProperty({ enum: ['USD', 'EUR', 'GBP', 'NGN'] })
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  toCurrency: 'USD' | 'EUR' | 'GBP' | 'NGN';

  @ApiProperty({ description: 'Amount in source minor units (e.g. cents)', example: 10000 })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}

