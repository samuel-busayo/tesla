import { IsDateString, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitKycDto {
  @ApiProperty({ example: 'PASSPORT', enum: ['NATIONAL_ID', 'PASSPORT', 'DRIVERS_LICENSE'] })
  @IsIn(['NATIONAL_ID', 'PASSPORT', 'DRIVERS_LICENSE'])
  idType: string;

  @ApiProperty({ example: 'A12345678' })
  @IsString()
  @MinLength(4)
  @MaxLength(60)
  idNumber: string;

  @ApiProperty({ example: 'US' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  country: string;

  @ApiProperty({ example: '1992-05-14' })
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({ example: '742 Evergreen Terrace, Austin, TX' })
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  residentialAddress: string;

  @ApiProperty({ required: false, default: 2, minimum: 1, maximum: 2 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2)
  requestedTier?: number;
}

