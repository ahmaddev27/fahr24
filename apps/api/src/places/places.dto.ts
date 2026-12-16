import { PlaceDetailsRequest, PlacesAutocompleteRequest } from '@fahr24/contracts';

/** Opt into the global ZodValidationPipe via the contract schemas. */
export class AutocompleteDto {
  static schema = PlacesAutocompleteRequest;
  query!: PlacesAutocompleteRequest['query'];
  sessionToken!: PlacesAutocompleteRequest['sessionToken'];
}

export class PlaceDetailsDto {
  static schema = PlaceDetailsRequest;
  placeId!: PlaceDetailsRequest['placeId'];
  sessionToken!: PlaceDetailsRequest['sessionToken'];
}
