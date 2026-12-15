import { CompareRequest } from "@fahr24/contracts";

/** Opts into the global ZodValidationPipe via the contract schema. */
export class CompareDto {
  static schema = CompareRequest;
  pickup!: CompareRequest["pickup"];
  destination!: CompareRequest["destination"];
  sortBy?: CompareRequest["sortBy"];
}
