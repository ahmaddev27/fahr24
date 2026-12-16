import { ConsentInput } from "@fahr24/contracts";

/** Opts into the global ZodValidationPipe via the contract schema. */
export class ConsentInputDto {
  static schema = ConsentInput;
  consentType!: ConsentInput["consentType"];
  granted!: ConsentInput["granted"];
}
