import { IsIn, IsInt, IsOptional, IsPositive, IsString, IsUUID, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateWithdrawalDto {
  @ApiProperty()
  @IsUUID()
  bankAccountId: string;

  @ApiProperty({ description: 'Gross withdrawal amount in minor units', example: 25000 })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiProperty({ enum: ['USD', 'EUR', 'GBP', 'NGN'], default: 'USD' })
  @IsOptional()
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  currency?: 'USD' | 'EUR' | 'GBP' | 'NGN';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}

