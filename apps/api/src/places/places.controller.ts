import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import type { PlaceDetailsResponse, PlacesAutocompleteResponse } from '@fahr24/contracts';
import { AutocompleteDto, PlaceDetailsDto } from './places.dto';
import { PlacesRateLimitGuard } from './rate-limit.guard';
import { PlacesService } from './places.service';

/** POST (not GET) so query text and place ids never land in URLs or access logs. */
@Controller('v1/places')
@UseGuards(PlacesRateLimitGuard)
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  @Post('autocomplete')
  @HttpCode(200)
  autocomplete(@Body() body: AutocompleteDto): Promise<PlacesAutocompleteResponse> {
    return this.places.autocomplete(body);
  }

  @Post('details')
  @HttpCode(200)
  details(@Body() body: PlaceDetailsDto): Promise<PlaceDetailsResponse> {
    return this.places.details(body);
  }
}
