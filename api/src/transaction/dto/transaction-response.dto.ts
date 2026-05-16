import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionStatus } from '../entities/transaction-status.enum';
import { TransactionType } from '../entities/transaction-type.enum';

export class TransactionDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'TXN-2026-0001', description: 'Unique transaction reference' })
  reference: string;

  @ApiProperty({ example: 1, description: 'Customer id' })
  customerId: number;

  @ApiProperty({ example: '100.50', description: 'Amount with 2 decimal places' })
  amount: string;

  @ApiProperty({ enum: TransactionType, example: TransactionType.DEPOSIT })
  type: TransactionType;

  @ApiProperty({ enum: TransactionStatus, example: TransactionStatus.PENDING })
  status: TransactionStatus;

  @ApiProperty({ example: 2, description: 'User id who created the transaction' })
  createdBy: number;

  @ApiPropertyOptional({
    example: 1,
    nullable: true,
    description: 'User id who approved or rejected (null while pending)',
  })
  approvedBy: number | null;

  @ApiProperty({ example: '2026-05-15T12:00:00.000Z' })
  createdAt: Date;
}

export class TransactionMessageResponseDto {
  @ApiProperty({ example: 'Transaction created' })
  message: string;

  @ApiProperty({ type: TransactionDto })
  transaction: TransactionDto;
}

export class TransactionListResponseDto {
  @ApiProperty({ type: [TransactionDto] })
  data: TransactionDto[];

  @ApiProperty({ example: 42 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;
}
