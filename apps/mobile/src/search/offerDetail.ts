import { Quote } from '@fahr24/contracts';
import type { I18n } from 'i18n-js';
import type { Locale } from '../i18n/messages';
import { formatEuroCents, formatRetrievedAt } from './presentation';
import { safeExternalUrl } from './safeExternalUrl';

export interface OfferDetailView {
  provider: string;
  product: string;
  fare: { min: string; max: string } | null;
  fareKind: string | null;
  includedFactors: string[];
  excludedFactors: string[];
  explanation: string | null;
  disclaimer: string | null;
  tariff: { sourceUrl: string | null; validFrom: string } | null;
  link: string | null;
  eta: string;
  availability: string;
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

/** Safely decodes the quote handed over via navigation params; null on anything invalid. */
export function parseQuoteParam(raw: string): Quote | null {
  try {
    const parsed = Quote.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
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
  return {
    provider: quote.providerId,
    product: quote.productName,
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
        }
      : null,
    link: safeExternalUrl(quote.bookingUrl),
    eta:
      quote.pickupEtaMinutes === null
        ? i18n.t('results.etaUnavailable')
        : i18n.t('results.etaMinutes', { count: quote.pickupEtaMinutes }),
    availability: i18n.t(`results.availability.${quote.availability}`),
    source: i18n.t(`results.source.${quote.source}`),
    retrievedAt: formatRetrievedAt(quote.retrievedAt),
  };
}
