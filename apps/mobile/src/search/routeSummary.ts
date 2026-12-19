import type { RouteSummary } from '@fahr24/contracts';
import type { I18n } from 'i18n-js';
import type { Locale } from '../i18n/messages';

const METERS_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

export function formatDistance(meters: number, locale: Locale): string {
  if (meters < METERS_PER_KM) return `${meters} m`;
  const km = (Math.round(meters / 100) / 10).toFixed(1);
  return `${locale === 'de' ? km.replace('.', ',') : km} km`;
}

export function formatDuration(seconds: number, locale: Locale): string {
  const total = Math.max(1, Math.round(seconds / SECONDS_PER_MINUTE));
  const hours = Math.floor(total / MINUTES_PER_HOUR);
  const minutes = total % MINUTES_PER_HOUR;
  const [h, m] = locale === 'de' ? ['Std.', 'Min.'] : ['h', 'min'];
  if (hours === 0) return `${minutes} ${m}`;
  return minutes === 0 ? `${hours} ${h}` : `${hours} ${h} ${minutes} ${m}`;
}

export interface RouteView {
  distance: string;
  duration: string;
  accessibilityLabel: string;
}

/** Null when the server sent no route: the card is hidden rather than showing invented numbers. */
export function describeRoute(
  route: RouteSummary | null | undefined,
  locale: Locale,
  i18n: I18n,
): RouteView | null {
  if (!route) return null;
  const distance = formatDistance(route.distanceMeters, locale);
  const duration = formatDuration(route.durationSeconds, locale);
  return {
    distance,
    duration,
    accessibilityLabel: i18n.t('results.route.accessibility', { distance, duration }),
  };
}

export interface TripParams {
  pickupLat: string;
  pickupLng: string;
  destLat: string;
  destLng: string;
  /** Text the user picked, kept on the device for the clipboard. Never sent to the API or logged. */
  pickupText?: string;
  destText?: string;
}

function endText(label: string, text: string | undefined, lat: string, lng: string, i18n: I18n) {
  const value = text?.trim();
  if (value) return `${label}: ${value}`;
  return `${label}: ${lat}, ${lng} (${i18n.t('results.copy.coordinatesOnly')})`;
}

/** Clipboard text: the picked address, or coordinates labelled as such when no text exists. Never logged. */
export function tripClipboardText(trip: TripParams, i18n: I18n): string {
  return [
    endText(i18n.t('results.copy.pickup'), trip.pickupText, trip.pickupLat, trip.pickupLng, i18n),
    endText(i18n.t('results.copy.destination'), trip.destText, trip.destLat, trip.destLng, i18n),
  ].join('\n');
}

type RouteParams = Record<string, string | string[] | undefined>;

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

/** Trip params as the results screen receives them (and hands them on to the offer screen). */
export function parseTripParams(params: RouteParams): TripParams {
  return {
    pickupLat: firstParam(params.pickupLat),
    pickupLng: firstParam(params.pickupLng),
    destLat: firstParam(params.destLat),
    destLng: firstParam(params.destLng),
    pickupText: firstParam(params.pickupText),
    destText: firstParam(params.destText),
  };
}

/** Copy and favorite need a route: a deep link to an offer without one hides them. */
export function hasTripCoordinates(trip: TripParams): boolean {
  return [trip.pickupLat, trip.pickupLng, trip.destLat, trip.destLng].every((v) => v !== '');
}
