import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AuditEntityType } from './audit-entity-type.enum';

@Entity({ name: 'audit_logs' })
@Index('IDX_audit_logs_user_id', ['userId'])
@Index('IDX_audit_logs_entity', ['entityType', 'entityId'])
@Index('IDX_audit_logs_customer_id', ['customerId'])
@Index('IDX_audit_logs_action', ['action'])
@Index('IDX_audit_logs_created_at', ['createdAt'])
export class AuditLogEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId: number | null;

  @Column()
  action: string;

  @Column({ name: 'entity_type', type: 'varchar', length: 32 })
  entityType: AuditEntityType;

  @Column({ name: 'entity_id', type: 'int' })
  entityId: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  /** Denormalized filter for customer-scoped activity (nullable for login, etc.) */
  @Column({ name: 'customer_id', type: 'int', nullable: true })
  customerId: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
