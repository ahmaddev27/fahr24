import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { PlaceDetailsResponse, PlacesAutocompleteResponse } from '@fahr24/contracts';
import { MAPS_GATEWAY } from '../maps/maps.tokens';
import { MapsGatewayError, type MapsGateway } from '../maps/maps.types';
import type { AutocompleteDto, PlaceDetailsDto } from './places.dto';

const SOURCE = 'MAPS_GATEWAY' as const;

@Injectable()
export class PlacesService {
  constructor(@Inject(MAPS_GATEWAY) private readonly maps: MapsGateway) {}

  async autocomplete(input: AutocompleteDto): Promise<PlacesAutocompleteResponse> {
    const predictions = await this.guarded(() =>
      this.maps.autocomplete({ query: input.query, sessionToken: input.sessionToken }),
    );
    return { predictions, source: SOURCE, retrievedAt: new Date().toISOString() };
  }

  async details(input: PlaceDetailsDto): Promise<PlaceDetailsResponse> {
    const location = await this.guarded(() =>
      this.maps.placeDetails({ placeId: input.placeId, sessionToken: input.sessionToken }),
    );
    return { location, source: SOURCE, retrievedAt: new Date().toISOString() };
  }

  /** Maps gateway failures to HTTP errors without echoing any request data. */
  private async guarded<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (err) {
      if (!(err instanceof MapsGatewayError)) throw err;
      if (err.status === 404) {
        throw new HttpException(
          { code: 'PLACE_NOT_FOUND', message: 'Place not found' },
          HttpStatus.NOT_FOUND,
        );
      }
      throw new HttpException(
        { code: 'UPSTREAM_UNAVAILABLE', message: 'Places lookup unavailable' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}
