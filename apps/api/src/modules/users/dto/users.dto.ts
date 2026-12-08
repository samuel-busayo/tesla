import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  IsIn,
  IsObject,
  IsDateString,
  Matches,
  ValidateNested,
  IsEmail,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class AddressDto {
  @IsOptional() @IsString() @MaxLength(150) street?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @IsString() @MaxLength(80) state?: string;
  @IsOptional() @IsString() @MaxLength(80) country?: string;
  @IsOptional() @IsString() @MaxLength(20) postalCode?: string;
}

export class BeneficiaryDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsString() @MinLength(2) @MaxLength(60) relationship: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
}

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(50) firstName?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(50) lastName?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsOptional() @IsString() @MaxLength(20) gender?: string;
  @IsOptional() @IsString() @MaxLength(80) nationality?: string;
  @IsOptional() @IsIn(['USD', 'EUR', 'GBP', 'NGN']) primaryCurrency?: string;
  @IsOptional() @IsString() @MaxLength(60) taxResidency?: string;
  @IsOptional() @IsString() @MaxLength(60) taxId?: string;
  @IsOptional() @ValidateNested() @Type(() => AddressDto) address?: AddressDto;
  @IsOptional() @ValidateNested() @Type(() => BeneficiaryDto) beneficiary?: BeneficiaryDto;
}

export class UpdateSuitabilityDto {
  @ApiProperty({ enum: ['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE'] })
  @IsIn(['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE'])
  riskTolerance: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';

  @ApiProperty({ example: { horizon: 'MEDIUM_TERM', experience: 'INTERMEDIATE', sourceOfFunds: 'SAVINGS' } })
  @IsObject()
  suitabilityProfile: Record<string, unknown>;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
    message: 'Password must contain uppercase, lowercase, number, and special character',
  })
  newPassword: string;
}

