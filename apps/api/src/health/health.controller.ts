import { Controller, Get } from '@nestjs/common';
import { HealthService, type HealthStatus } from './health.service';
import { ReadinessService, type ReadinessStatus } from './readiness.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthService,
    private readonly readiness: ReadinessService,
  ) {}

  @Get()
  check(): HealthStatus {
    return this.health.check();
  }

  @Get('ready')
  ready(): Promise<ReadinessStatus> {
    return this.readiness.check();
  }
}
