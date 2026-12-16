import { Global, Module } from '@nestjs/common';
import { Metrics, MetricsService } from './metrics.service';

@Global()
@Module({
  providers: [{ provide: Metrics, useClass: MetricsService }],
  exports: [Metrics],
})
export class MetricsModule {}
