import type { Quote } from '@fahr24/contracts';
import type { I18n } from 'i18n-js';
import type { Locale } from '../i18n/messages';
import { formatEuroCents, formatFare, formatRetrievedAt, productSubtitle } from './presentation';
import { providerDisplayName } from './providerNames';
import { safeExternalUrl } from './safeExternalUrl';

export interface OfferDetailView {
  provider: string;
  subtitle: string | null;
  product: string;
  /** Price line for the header: the range, or the 'no price' text. Never 0 €. */
  price: string;
  fare: { min: string; max: string } | null;
  fareKind: string | null;
  includedFactors: string[];
  excludedFactors: string[];
  explanation: string | null;
  disclaimer: string | null;
  tariff: { sourceUrl: string | null; validFrom: string; validTo: string | null } | null;
  link: string | null;
  eta: string;
  availability: string;
  availabilityValue: string;
  source: string;
  retrievedAt: string;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatValidFrom(iso: string, locale: Locale): string {
  const match = ISO_DATE.exec(iso);
  if (!match) return iso;
  const [, year, month, day] = match;
  return locale === 'de' ? `${day}.${month}.${year}` : iso;
}

function factorList(i18n: I18n, key: string): string[] {
  const value = i18n.t(key, { returnObjects: true }) as unknown;
  return Array.isArray(value) ? (value as string[]) : [];
}

function fareSection(quote: Quote, locale: Locale) {
  if (!quote.fare) return null;
  return {
    min: formatEuroCents(quote.fare.minAmountCents, locale),
    max: formatEuroCents(quote.fare.maxAmountCents, locale),
  };
}

export function describeOfferDetail(quote: Quote, locale: Locale, i18n: I18n): OfferDetailView {
  const isRange = quote.fare?.kind === 'RANGE';
  const provider = providerDisplayName(quote.providerId);
  return {
    provider,
    subtitle: productSubtitle(provider, quote.productName),
    product: quote.productName,
    price: formatFare(quote.fare, locale) ?? i18n.t('results.noPrice'),
    fare: fareSection(quote, locale),
    fareKind: quote.fare ? i18n.t(`results.kind.${quote.fare.kind}`) : null,
    includedFactors: isRange ? factorList(i18n, 'detail.included') : [],
    excludedFactors: isRange ? factorList(i18n, 'detail.excluded') : [],
    explanation: quote.fare ? null : i18n.t('detail.noFareExplanation'),
    disclaimer: quote.disclaimer,
    tariff: quote.tariff
      ? {
          sourceUrl: safeExternalUrl(quote.tariff.sourceUrl),
          validFrom: formatValidFrom(quote.tariff.validFrom, locale),
          validTo: quote.tariff.validTo ? formatValidFrom(quote.tariff.validTo, locale) : null,
        }
      : null,
    link: safeExternalUrl(quote.bookingUrl),
    eta:
      quote.pickupEtaMinutes === null
        ? i18n.t('results.etaUnavailable')
        : i18n.t('results.etaMinutes', { count: quote.pickupEtaMinutes }),
    availability: i18n.t(`results.availability.${quote.availability}`),
    availabilityValue: i18n.t(`results.availabilityValue.${quote.availability}`),
    source: i18n.t(`results.source.${quote.source}`),
    retrievedAt: formatRetrievedAt(quote.retrievedAt),
  };
}
