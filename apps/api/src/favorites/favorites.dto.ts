import { FavoriteInput } from "@fahr24/contracts";

/** Opts into the global ZodValidationPipe via the contract schema. */
export class FavoriteInputDto {
  static schema = FavoriteInput;
  label!: FavoriteInput["label"];
  displayName!: FavoriteInput["displayName"];
  coordinates!: FavoriteInput["coordinates"];
}
