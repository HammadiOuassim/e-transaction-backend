import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  EntityNotFoundError,
  Repository,
} from 'typeorm';
import { TransactionEntity } from '../entities/transaction.entity';
import { TransactionStatus } from '../entities/transaction-status.enum';
import { TransactionType } from '../entities/transaction-type.enum';
import { CreateTransactionDto } from '../dto/create-transaction.dto';
import { QueryTransactionsDto } from '../dto/query-transactions.dto';
import { CustomerService } from '../../customer/services/customer.service';
import { CustomerStatus } from '../../customer/entities/customer-status.enum';
import { AuditService } from '../../audit/services/audit.service';
import { AuditAction } from '../../audit/entities/audit-action.enum';
import { AuditEntityType } from '../../audit/entities/audit-entity-type.enum';
import { insufficientWalletBalanceMessage } from '../../common/constants/wallet-messages';
import { randomBytes } from 'crypto';

@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);

  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionRepo: Repository<TransactionEntity>,
    private readonly customerService: CustomerService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  private wrapError(error: unknown, context: string): never {
    if (error instanceof EntityNotFoundError) {
      this.logger.warn({ context, msg: (error as Error).message }, 'Resource not found');
      throw new NotFoundException(`${context} not found`);
    }
    if (
      error instanceof ConflictException ||
      error instanceof BadRequestException ||
      error instanceof NotFoundException
    ) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    this.logger.error({ context, error: message }, 'Internal server error');
    throw new InternalServerErrorException('An unexpected error occurred');
  }

  /**
   * Loads a pending transaction with FOR UPDATE inside the active DB transaction.
   */
  private async lockPendingTransaction(
    manager: EntityManager,
    id: number,
  ): Promise<TransactionEntity> {
    const tx = await manager.findOne(TransactionEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });

    if (!tx) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }

    if (tx.status !== TransactionStatus.PENDING) {
      this.logger.warn(
        { transactionId: id, status: tx.status },
        'Transaction decision rejected: not pending',
      );
      throw new ConflictException(
        `Transaction is already ${tx.status} and cannot be modified`,
      );
    }

    return tx;
  }

  private async generateUniqueReference(): Promise<string> {
    for (let attempt = 0; attempt < 15; attempt++) {
      const ref = `TXN-${Date.now()}-${randomBytes(4).toString('hex').toUpperCase()}`;
      const exists = await this.transactionRepo.exist({ where: { reference: ref } });
      if (!exists) {
        return ref;
      }
    }
    throw new InternalServerErrorException('Could not generate a unique transaction reference');
  }

  async create(
    dto: CreateTransactionDto,
    actorUserId: number,
  ): Promise<TransactionEntity> {
    const customer = await this.customerService.findActiveCustomer(dto.customerId);

    if (customer.status === CustomerStatus.SUSPENDED) {
      this.logger.warn(
        { customerId: dto.customerId, actorUserId },
        'Transaction create rejected: customer suspended',
      );
      throw new BadRequestException('Cannot create transaction for suspended customer');
    }

    const reference =
      dto.reference?.trim() && dto.reference.trim().length > 0
        ? dto.reference.trim()
        : await this.generateUniqueReference();

    const existing = await this.transactionRepo.findOne({ where: { reference } });
    if (existing) {
      this.logger.warn({ reference, actorUserId }, 'Transaction create rejected: duplicate reference');
      throw new ConflictException('Transaction reference already exists');
    }

    const amount = dto.amount.toFixed(2);
    if (dto.type === TransactionType.WITHDRAWAL) {
      const balance = parseFloat(customer.walletBalance);
      if (balance < parseFloat(amount)) {
        this.logger.warn(
          { customerId: dto.customerId, amount, balance: customer.walletBalance },
          'Transaction create rejected: withdrawal exceeds balance',
        );
        throw new BadRequestException(
          insufficientWalletBalanceMessage(amount, customer.walletBalance),
        );
      }
    }

    try {
      const tx = this.transactionRepo.create({
        reference,
        customerId: dto.customerId,
        amount,
        type: dto.type,
        status: TransactionStatus.PENDING,
        createdBy: actorUserId,
        approvedBy: null,
      });
      const saved = await this.transactionRepo.save(tx);

      this.logger.log(
        {
          transactionId: saved.id,
          reference: saved.reference,
          customerId: saved.customerId,
          type: saved.type,
          amount: saved.amount,
          createdBy: actorUserId,
        },
        'Transaction created',
      );

      await this.auditService.recordSafe({
        userId: actorUserId,
        action: AuditAction.TRANSACTION_CREATED,
        entityType: AuditEntityType.TRANSACTION,
        entityId: saved.id,
        customerId: dto.customerId,
        metadata: {
          reference: saved.reference,
          amount: saved.amount,
          type: saved.type,
        },
      });

      return saved;
    } catch (err) {
      throw this.wrapError(err, 'Create transaction');
    }
  }

  async findAllPaginated(query: QueryTransactionsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const qb = this.transactionRepo
      .createQueryBuilder('t')
      .orderBy('t.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.customerId) {
      qb.andWhere('t.customerId = :customerId', { customerId: query.customerId });
    }
    if (query.status) {
      qb.andWhere('t.status = :status', { status: query.status });
    }

    const [data, total] = await qb.getManyAndCount();
    this.logger.debug({ total, page, limit, filters: query }, 'Transactions listed');
    return { data, total, page, limit };
  }

  async findOne(id: number): Promise<TransactionEntity> {
    try {
      const tx = await this.transactionRepo.findOneByOrFail({ id });
      this.logger.debug({ transactionId: id }, 'Transaction retrieved');
      return tx;
    } catch (err) {
      throw this.wrapError(err, `Transaction with ID ${id}`);
    }
  }

  async approve(id: number, actorUserId: number): Promise<TransactionEntity> {
    try {
      const updated = await this.dataSource.transaction(async (manager) => {
        const tx = await this.lockPendingTransaction(manager, id);

        await this.customerService.updateWalletBalance(
          tx.customerId,
          tx.amount,
          tx.type,
          manager,
        );

        tx.status = TransactionStatus.APPROVED;
        tx.approvedBy = actorUserId;
        return manager.save(tx);
      });

      this.logger.log(
        {
          transactionId: updated.id,
          reference: updated.reference,
          customerId: updated.customerId,
          type: updated.type,
          amount: updated.amount,
          approvedBy: actorUserId,
        },
        'Transaction approved',
      );

      await this.auditService.recordSafe({
        userId: actorUserId,
        action: AuditAction.TRANSACTION_APPROVED,
        entityType: AuditEntityType.TRANSACTION,
        entityId: updated.id,
        customerId: updated.customerId,
        metadata: {
          reference: updated.reference,
          amount: updated.amount,
          type: updated.type,
        },
      });

      return updated;
    } catch (err) {
      throw this.wrapError(err, 'Transaction approval');
    }
  }

  async reject(id: number, actorUserId: number): Promise<TransactionEntity> {
    try {
      const updated = await this.dataSource.transaction(async (manager) => {
        const tx = await this.lockPendingTransaction(manager, id);

        await this.customerService.assertActiveCustomerInTransaction(
          tx.customerId,
          manager,
        );

        tx.status = TransactionStatus.REJECTED;
        tx.approvedBy = actorUserId;
        return manager.save(tx);
      });

      this.logger.log(
        {
          transactionId: updated.id,
          reference: updated.reference,
          customerId: updated.customerId,
          rejectedBy: actorUserId,
        },
        'Transaction rejected',
      );

      await this.auditService.recordSafe({
        userId: actorUserId,
        action: AuditAction.TRANSACTION_REJECTED,
        entityType: AuditEntityType.TRANSACTION,
        entityId: updated.id,
        customerId: updated.customerId,
        metadata: {
          reference: updated.reference,
          amount: updated.amount,
          type: updated.type,
        },
      });

      return updated;
    } catch (err) {
      throw this.wrapError(err, 'Transaction rejection');
    }
  }
}
