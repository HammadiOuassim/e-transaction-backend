import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CacheHealthIndicator } from './indicators/cache/cache.health-indicator';

@ApiTags('health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly cacheHealthIndicator: CacheHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Perform a health check on the API, Cache, and DB' })
  @ApiResponse({ status: 200, description: 'API is healthy' })
  healthCheck() {
    return this.health.check([
      () => this.db.pingCheck('db'),
      () => this.cacheHealthIndicator.isHealthy(),
    ]);
  }
}
