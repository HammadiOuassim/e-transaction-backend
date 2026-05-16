import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/user/guards/jwt-auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserRole } from 'src/user/entities/user-role.enum';
import { CustomerService } from './services/customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomersDto } from './dto/query-customers.dto';
import { QueryAuditLogsDto } from '../audit/dto/query-audit-logs.dto';
import { AuditLogListResponseDto } from '../audit/dto/audit-log-response.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { JwtUser } from 'src/user/interfacess/jwt-user.interface';

@ApiTags('customers')
@ApiBearerAuth()
@Controller('customers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({ summary: 'List customers (paginated + search)' })
  @ApiResponse({ status: 200, description: 'List of customers retrieved successfully' })
  async list(@Query() query: QueryCustomersDto) {
    return this.customerService.findAllPaginated(query);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({ summary: 'Create customer' })
  @ApiResponse({ status: 201, description: 'Customer created successfully' })
  async create(
    @Body() dto: CreateCustomerDto,
    @CurrentUser() user: JwtUser,
  ) {
    const customer = await this.customerService.create(dto, user.id);
    return { message: 'Customer created', customer };
  }

  @Get(':id/logs')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'View audit logs for a customer (paginated)',
    description: 'Same data as GET /audit-logs?customerId=:id',
  })
  @ApiResponse({ status: 200, type: AuditLogListResponseDto })
  async logs(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: QueryAuditLogsDto,
  ) {
    return this.customerService.getAuditLogs(id, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({ summary: 'Get customer by id' })
  async getOne(@Param('id', ParseIntPipe) id: number) {
    const customer = await this.customerService.findOne(id);
    return { message: 'Customer retrieved', customer };
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({ summary: 'Update customer' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerDto,
    @CurrentUser() user: JwtUser,
  ) {
    const customer = await this.customerService.update(id, dto, user.id);
    return { message: 'Customer updated', customer };
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete customer (admin only)' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtUser,
  ) {
    await this.customerService.softDelete(id, user.id);
    return { message: 'Customer deleted' };
  }
}
