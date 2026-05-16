import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomerModule } from '../customer/customer.module';
import { UserModule } from '../user/user.module';
import { AuditModule } from '../audit/audit.module';
import { TransactionEntity } from './entities/transaction.entity';
import { TransactionService } from './services/transaction.service';
import { TransactionController } from './transaction.controller';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransactionEntity]),
    CustomerModule,
    UserModule,
    AuditModule,
  ],
  controllers: [TransactionController],
  providers: [TransactionService, RolesGuard],
  exports: [TransactionService],
})
export class TransactionModule {}
