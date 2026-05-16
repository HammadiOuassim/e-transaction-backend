import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AuditEntityType } from '../entities/audit-entity-type.enum';

export class AuditLogDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiPropertyOptional({ example: 2, nullable: true })
  userId: number | null;

  @ApiProperty({ example: 'TRANSACTION_APPROVED' })
  action: string;

  @ApiProperty({ enum: AuditEntityType, example: AuditEntityType.TRANSACTION })
  entityType: AuditEntityType;

  @ApiProperty({ example: 10 })
  entityId: number;

  @ApiPropertyOptional({ example: { reference: 'TXN-001' } })
  metadata: Record<string, unknown> | null;

  @ApiPropertyOptional({ example: 1, nullable: true })
  customerId: number | null;

  @ApiProperty({ example: '2026-05-15T12:00:00.000Z' })
  createdAt: Date;
}

export class AuditLogListResponseDto {
  @ApiProperty({ type: [AuditLogDto] })
  data: AuditLogDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;
}
