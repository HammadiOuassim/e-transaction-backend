import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { TransactionType } from '../entities/transaction-type.enum';

export class CreateTransactionDto {
  @ApiProperty({
    example: 1,
    description: 'Target customer id',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId: number;

  @ApiPropertyOptional({
    example: 'TXN-2026-0001',
    description:
      'Optional unique reference. If omitted, a reference is auto-generated (e.g. TXN-1736…-A3F2).',
  })
  @ValidateIf((_, v) => v !== undefined && v !== null && String(v).trim() !== '')
  @IsString()
  @MinLength(1)
  reference?: string;

  @ApiProperty({
    example: 100.5,
    description: 'Positive amount; max 2 decimal places',
    minimum: 0.01,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @ApiProperty({
    enum: TransactionType,
    example: TransactionType.DEPOSIT,
    description: '`deposit` credits wallet on approval; `withdrawal` debits on approval',
  })
  @IsEnum(TransactionType)
  type: TransactionType;
}
