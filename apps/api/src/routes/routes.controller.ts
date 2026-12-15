import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import type { RouteEstimateResponse } from "@fahr24/contracts";
import { RouteEstimateDto } from "./route-estimate.dto";
import { RouteEstimateService } from "./route-estimate.service";

@Controller("v1/routes")
export class RoutesController {
  constructor(private readonly service: RouteEstimateService) {}

  @Post("estimate")
  @HttpCode(200)
  estimate(@Body() body: RouteEstimateDto): Promise<RouteEstimateResponse> {
    return this.service.estimate(body);
  }
}
