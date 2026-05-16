import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, EntityManager, Repository, EntityNotFoundError } from 'typeorm';
import { CustomerEntity } from '../entities/customer.entity';
import { CustomerStatus } from '../entities/customer-status.enum';
import { CreateCustomerDto } from '../dto/create-customer.dto';
import { UpdateCustomerDto } from '../dto/update-customer.dto';
import { QueryCustomersDto } from '../dto/query-customers.dto';
import { TransactionType } from '../../transaction/entities/transaction-type.enum';
import { insufficientWalletBalanceMessage } from '../../common/constants/wallet-messages';
import { AuditService } from '../../audit/services/audit.service';
import { AuditAction } from '../../audit/entities/audit-action.enum';
import { AuditEntityType } from '../../audit/entities/audit-entity-type.enum';
import { QueryAuditLogsDto } from '../../audit/dto/query-audit-logs.dto';

@Injectable()
export class CustomerService {
  private readonly logger = new Logger(CustomerService.name);

  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customerRepo: Repository<CustomerEntity>,
    private readonly auditService: AuditService,
  ) {}

  private wrapError(error: unknown, context: string): never {
    if (error instanceof EntityNotFoundError) {
      this.logger.warn({ context, msg: error.message }, 'Resource not found');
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

  async assertActiveCustomerInTransaction(
    customerId: number,
    manager: EntityManager,
  ): Promise<CustomerEntity> {
    const customer = await manager.findOne(CustomerEntity, {
      where: { id: customerId },
      lock: { mode: 'pessimistic_write' },
      withDeleted: true,
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }
    if (customer.deletedAt) {
      throw new BadRequestException('Customer has been deleted');
    }
    if (customer.status === CustomerStatus.SUSPENDED) {
      throw new BadRequestException('Customer is suspended');
    }

    return customer;
  }

  async updateWalletBalance(
    customerId: number,
    amount: string,
    type: TransactionType,
    manager: EntityManager,
  ): Promise<void> {
    const customer = await this.assertActiveCustomerInTransaction(customerId, manager);

    const current = parseFloat(customer.walletBalance);
    const delta = parseFloat(amount);

    if (type === TransactionType.DEPOSIT) {
      customer.walletBalance = (current + delta).toFixed(2);
      this.logger.log(
        { customerId, type, amount, newBalance: customer.walletBalance },
        'Wallet credited on deposit approval',
      );
    } else {
      if (current < delta) {
        this.logger.warn(
          { customerId, amount, balance: customer.walletBalance },
          'Approval rejected: insufficient wallet balance',
        );
        throw new BadRequestException(
          insufficientWalletBalanceMessage(amount, customer.walletBalance),
        );
      }
      customer.walletBalance = (current - delta).toFixed(2);
      this.logger.log(
        { customerId, type, amount, newBalance: customer.walletBalance },
        'Wallet debited on withdrawal approval',
      );
    }

    await manager.save(customer);
  }

  async create(dto: CreateCustomerDto, actorUserId?: number): Promise<CustomerEntity> {
    const email = dto.email.trim().toLowerCase();
    const dup = await this.customerRepo.findOne({ where: { email } });
    if (dup) throw new ConflictException('Email already in use');

    try {
      const row = this.customerRepo.create({
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        email,
        phone: dto.phone.trim(),
        status: dto.status ?? CustomerStatus.ACTIVE,
        walletBalance: '0.00',
      });
      const saved = await this.customerRepo.save(row);

      await this.auditService.recordSafe({
        userId: actorUserId,
        action: AuditAction.CUSTOMER_CREATED,
        entityType: AuditEntityType.CUSTOMER,
        entityId: saved.id,
        customerId: saved.id,
        metadata: { email: saved.email },
      });

      return saved;
    } catch (err) {
      throw this.wrapError(err, 'Create Customer');
    }
  }

  async findAllPaginated(query: QueryCustomersDto) {
    try {
      const page = query.page ?? 1;
      const limit = query.limit ?? 10;
      const qb = this.customerRepo
        .createQueryBuilder('c')
        .where('c.deletedAt IS NULL')
        .orderBy('c.createdAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit);

      if (query.q?.trim()) {
        const term = `%${query.q.trim()}%`;
        qb.andWhere(
          new Brackets((w) => {
            w.where('c.email ILIKE :term', { term })
              .orWhere('c.phone ILIKE :term', { term })
              .orWhere('c.firstName ILIKE :term', { term })
              .orWhere('c.lastName ILIKE :term', { term });
          }),
        );
      }

      const [data, total] = await qb.getManyAndCount();
      return { data, total, page, limit };
    } catch (err) {
      throw this.wrapError(err, 'Fetch Customers');
    }
  }

  async findOne(id: number): Promise<CustomerEntity> {
    try {
      return await this.customerRepo.findOneByOrFail({ id });
    } catch (err) {
      throw this.wrapError(err, `Customer with ID ${id}`);
    }
  }

  async findActiveCustomer(id: number): Promise<CustomerEntity> {
    const customer = await this.customerRepo.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!customer) {
      this.logger.warn({ customerId: id }, 'Customer not found');
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    if (customer.deletedAt) {
      this.logger.warn({ customerId: id }, 'Operation blocked: customer soft-deleted');
      throw new BadRequestException('Customer has been deleted');
    }

    return customer;
  }

  async update(
    id: number,
    dto: UpdateCustomerDto,
    actorUserId: number,
  ): Promise<CustomerEntity> {
    const customer = await this.findOne(id);

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const other = await this.customerRepo.findOneBy({ email });
      if (other && other.id !== id) throw new ConflictException('Email already in use');
      customer.email = email;
    }

    if (dto.firstName) customer.firstName = dto.firstName.trim();
    if (dto.lastName) customer.lastName = dto.lastName.trim();
    if (dto.phone) customer.phone = dto.phone.trim();
    if (dto.status) customer.status = dto.status;

    const saved = await this.customerRepo.save(customer);
    await this.auditService.recordSafe({
      userId: actorUserId,
      action: AuditAction.CUSTOMER_UPDATED,
      entityType: AuditEntityType.CUSTOMER,
      entityId: saved.id,
      customerId: saved.id,
      metadata: { fields: Object.keys(dto) },
    });
    return saved;
  }

  async softDelete(id: number, actorUserId: number): Promise<void> {
    const customer = await this.findOne(id);
    await this.customerRepo.softRemove(customer);
    await this.auditService.recordSafe({
      userId: actorUserId,
      action: AuditAction.CUSTOMER_DELETED,
      entityType: AuditEntityType.CUSTOMER,
      entityId: id,
      customerId: id,
      metadata: { email: customer.email },
    });
  }

  async getAuditLogs(customerId: number, query: QueryAuditLogsDto) {
    await this.findOne(customerId);
    return this.auditService.findAllPaginated({
      ...query,
      customerId,
    });
  }
}
