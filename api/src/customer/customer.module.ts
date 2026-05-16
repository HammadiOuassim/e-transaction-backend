import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { AuditModule } from '../audit/audit.module';
import { CustomerEntity } from './entities/customer.entity';
import { CustomerService } from './services/customer.service';
import { CustomerController } from './customer.controller';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([CustomerEntity]),
    UserModule,
    AuditModule,
  ],
  controllers: [CustomerController],
  providers: [CustomerService, RolesGuard],
  exports: [CustomerService],
})
export class CustomerModule {}
