import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import type { CompareResponse } from "@fahr24/contracts";
import { CompareDto } from "./compare.dto";
import { CompareService } from "./compare.service";

@Controller("v1/quotes")
export class QuotesController {
  constructor(private readonly compareService: CompareService) {}

  @Post("compare")
  @HttpCode(200)
  compare(@Body() body: CompareDto): Promise<CompareResponse> {
    return this.compareService.compare(body);
  }
}
