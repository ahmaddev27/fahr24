import { RouteEstimateRequest } from '@fahr24/contracts';

/** Opts into the global ZodValidationPipe via the contract schema. */
export class RouteEstimateDto {
  static schema = RouteEstimateRequest;
  origin!: RouteEstimateRequest['origin'];
  destination!: RouteEstimateRequest['destination'];
}
