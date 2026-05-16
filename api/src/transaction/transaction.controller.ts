import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/user/guards/jwt-auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserRole } from 'src/user/entities/user-role.enum';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { JwtUser } from 'src/user/interfacess/jwt-user.interface';
import { TransactionService } from './services/transaction.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import {
  ApiTransactionApproveResponses,
  ApiTransactionCreateResponses,
  ApiTransactionGetResponses,
  ApiTransactionIdParam,
  ApiTransactionListResponses,
  ApiTransactionRejectResponses,
} from './dto/swagger-transaction.decorators';

@ApiTags('transactions')
@ApiBearerAuth()
@Controller('transactions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'List transactions',
    description:
      'Returns a paginated list. Filter by `customerId` and/or `status` (pending, approved, rejected).',
  })
  @ApiTransactionListResponses()
  async list(@Query() query: QueryTransactionsDto) {
    return this.transactionService.findAllPaginated(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Create pending transaction',
    description:
      'Creates a transaction in `pending` status. `reference` is optional — if omitted the server generates a unique value (e.g. TXN-…). ' +
      'Withdrawals are rejected when amount exceeds balance. Returns HTTP 201. Soft-deleted customers return 400.',
  })
  @ApiBody({ type: CreateTransactionDto })
  @ApiTransactionCreateResponses()
  async create(
    @Body() dto: CreateTransactionDto,
    @CurrentUser() user: JwtUser,
  ) {
    const transaction = await this.transactionService.create(dto, user.id);
    return { message: 'Transaction created', transaction };
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({ summary: 'Get transaction by id' })
  @ApiTransactionIdParam()
  @ApiTransactionGetResponses()
  async getOne(@Param('id', ParseIntPipe) id: number) {
    const transaction = await this.transactionService.findOne(id);
    return { message: 'Transaction retrieved', transaction };
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Approve transaction (admin)',
    description:
      'Approves a pending transaction inside a DB transaction with row locking. ' +
      '`deposit` increases wallet balance; `withdrawal` decreases it (re-validates balance).',
  })
  @ApiTransactionIdParam()
  @ApiTransactionApproveResponses()
  async approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtUser,
  ) {
    const transaction = await this.transactionService.approve(id, user.id);
    return { message: 'Transaction approved', transaction };
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Reject transaction (admin)',
    description:
      'Rejects a pending transaction. Wallet balance is not changed. Sets `approvedBy` to the acting admin user.',
  })
  @ApiTransactionIdParam()
  @ApiTransactionRejectResponses()
  async reject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtUser,
  ) {
    const transaction = await this.transactionService.reject(id, user.id);
    return { message: 'Transaction rejected', transaction };
  }
}
