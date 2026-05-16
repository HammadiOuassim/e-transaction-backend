import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/user/guards/jwt-auth/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserRole } from 'src/user/entities/user-role.enum';
import { AuditService } from './services/audit.service';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto';
import { AuditLogListResponseDto } from './dto/audit-log-response.dto';

@ApiTags('audit-logs')
@ApiBearerAuth()
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'List audit logs (paginated)',
    description:
      'Global activity log. Filter by `userId`, `entityType`, `entityId`, `customerId`, or `action`. ' +
      'Admin and operator can view per assignment permission matrix.',
  })
  @ApiOkResponse({ description: 'Paginated audit logs', type: AuditLogListResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' })
  @ApiForbiddenResponse({ description: 'Insufficient role' })
  async list(@Query() query: QueryAuditLogsDto) {
    return this.auditService.findAllPaginated(query);
  }
}
