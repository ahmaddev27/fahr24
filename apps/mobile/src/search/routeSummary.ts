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
}

/** Text for the clipboard only: the search holds coordinates, so those are what gets copied. Never logged. */
export function tripClipboardText(trip: TripParams, i18n: I18n): string {
  return [
    `${i18n.t('results.copy.pickup')}: ${trip.pickupLat}, ${trip.pickupLng}`,
    `${i18n.t('results.copy.destination')}: ${trip.destLat}, ${trip.destLng}`,
  ].join('\n');
}
