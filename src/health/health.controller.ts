import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthCheckService) {}

  /** Liveness: no dependency checks; a failure here means "restart me". */
  @Get('live')
  @HealthCheck()
  live() {
    return this.health.check([]);
  }
}
