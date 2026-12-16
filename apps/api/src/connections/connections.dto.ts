import { AuthorizeRequest, CallbackRequest } from "@fahr24/contracts";

/** Opt into the global ZodValidationPipe via the contract schema. */
export class AuthorizeRequestDto {
  static schema = AuthorizeRequest;
  redirectUri!: AuthorizeRequest["redirectUri"];
}

export class CallbackRequestDto {
  static schema = CallbackRequest;
  code!: CallbackRequest["code"];
  state!: CallbackRequest["state"];
}
