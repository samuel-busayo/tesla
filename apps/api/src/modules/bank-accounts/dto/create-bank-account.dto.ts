import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBankAccountDto {
  @ApiProperty({ example: 'Mercury Commercial Bank (ACH)' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  bankName: string;

  @ApiProperty({ example: 'MERCURY_US' })
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  bankCode: string;

  @ApiProperty({ example: '0042891042' })
  @IsString()
  @MinLength(6)
  @MaxLength(34)
  accountNumber: string;

  @ApiProperty({ example: 'Jane Mercer' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  accountName: string;

  @ApiProperty({ required: false, enum: ['USD', 'EUR', 'GBP', 'NGN'], default: 'USD' })
  @IsOptional()
  @IsIn(['USD', 'EUR', 'GBP', 'NGN'])
  currency?: 'USD' | 'EUR' | 'GBP' | 'NGN';
}

