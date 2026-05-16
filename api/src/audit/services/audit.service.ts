import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditEntityType } from '../entities/audit-entity-type.enum';
import { AuditAction } from '../entities/audit-action.enum';
import { QueryAuditLogsDto } from '../dto/query-audit-logs.dto';

export interface RecordAuditParams {
  userId?: number | null;
  action: AuditAction | string;
  entityType: AuditEntityType;
  entityId: number;
  metadata?: Record<string, unknown>;
  customerId?: number | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditRepo: Repository<AuditLogEntity>,
  ) {}

  async record(params: RecordAuditParams): Promise<AuditLogEntity> {
    const row = this.auditRepo.create({
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata ?? null,
      customerId: params.customerId ?? null,
    });
    const saved = await this.auditRepo.save(row);

    this.logger.log(
      {
        auditId: saved.id,
        action: saved.action,
        entityType: saved.entityType,
        entityId: saved.entityId,
        userId: saved.userId,
      },
      'Audit log recorded',
    );

    return saved;
  }

  /** Persists audit without failing the caller (e.g. login). */
  async recordSafe(params: RecordAuditParams): Promise<void> {
    try {
      await this.record(params);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(
        { action: params.action, entityType: params.entityType, err: message },
        'Audit log failure',
      );
    }
  }

  async recordLogin(userId: number, metadata?: Record<string, unknown>): Promise<void> {
    await this.recordSafe({
      userId,
      action: AuditAction.LOGIN,
      entityType: AuditEntityType.USER,
      entityId: userId,
      metadata: metadata ?? undefined,
      customerId: null,
    });
  }

  async findAllPaginated(query: QueryAuditLogsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.auditRepo
      .createQueryBuilder('a')
      .orderBy('a.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.userId) {
      qb.andWhere('a.userId = :userId', { userId: query.userId });
    }
    if (query.entityType) {
      qb.andWhere('a.entityType = :entityType', { entityType: query.entityType });
    }
    if (query.entityId) {
      qb.andWhere('a.entityId = :entityId', { entityId: query.entityId });
    }
    if (query.customerId) {
      qb.andWhere('a.customerId = :customerId', { customerId: query.customerId });
    }
    if (query.action?.trim()) {
      qb.andWhere('a.action ILIKE :actionPattern', {
        actionPattern: `%${query.action.trim()}%`,
      });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }
}
