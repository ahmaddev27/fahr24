import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import type { RouteEstimateResponse } from '@fahr24/contracts';
import { PricingRateLimitGuard } from '../pricing-limit/pricing-rate-limit.guard';
import { RouteEstimateDto } from './route-estimate.dto';
import { RouteEstimateService } from './route-estimate.service';

@Controller('v1/routes')
@UseGuards(PricingRateLimitGuard)
export class RoutesController {
  constructor(private readonly service: RouteEstimateService) {}

  @Post('estimate')
  @HttpCode(200)
  estimate(@Body() body: RouteEstimateDto): Promise<RouteEstimateResponse> {
    return this.service.estimate(body);
  }
}
