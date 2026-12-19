import { SocialLoginRequest } from '@fahr24/contracts';

/** Opts into the global ZodValidationPipe via the contract schema. */
export class SocialLoginDto {
  static schema = SocialLoginRequest;
  idToken!: SocialLoginRequest['idToken'];
  nonce!: SocialLoginRequest['nonce'];
}
