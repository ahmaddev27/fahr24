import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import type { CompareResponse } from '@fahr24/contracts';
import { PricingRateLimitGuard } from '../pricing-limit/pricing-rate-limit.guard';
import { CompareDto } from './compare.dto';
import { CompareService } from './compare.service';

@Controller('v1/quotes')
@UseGuards(PricingRateLimitGuard)
export class QuotesController {
  constructor(private readonly compareService: CompareService) {}

  @Post('compare')
  @HttpCode(200)
  compare(@Body() body: CompareDto): Promise<CompareResponse> {
    return this.compareService.compare(body);
  }
}
