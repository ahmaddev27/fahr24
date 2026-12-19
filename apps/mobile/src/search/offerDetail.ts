import { fareRangeFromBreakdown, type FareBreakdown, type Quote } from '@fahr24/contracts';
import type { I18n } from 'i18n-js';
import type { Locale } from '../i18n/messages';
import { formatEuroCents, formatFare, formatRetrievedAt, productSubtitle } from './presentation';
import { providerDisplayName } from './providerNames';
import { safeExternalUrl } from './safeExternalUrl';

/** One labelled amount; `text` is the single sentence screen readers get. */
export interface BreakdownRow {
  label: string;
  amount: string;
  text: string;
}

export interface OfferDetailView {
  provider: string;
  subtitle: string | null;
  product: string;
  /** Price line for the header: the range, or the 'no price' text. Never 0 €. */
  price: string;
  fareKind: string | null;
  includedFactors: string[];
  excludedFactors: string[];
  /** Amounts per part, only when the quote carries them. Never computed on the client. */
  breakdown: BreakdownRow[] | null;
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

/** The breakdown, only when it reproduces the quoted range exactly; never show contradicting parts. */
function consistentBreakdown(quote: Quote): FareBreakdown | undefined {
  const parts = quote.tariff?.breakdown;
  const fare = quote.fare;
  if (!parts || fare?.kind !== 'RANGE') return undefined;
  const { minCents, maxCents } = fareRangeFromBreakdown(parts);
  return minCents === fare.minAmountCents && maxCents === fare.maxAmountCents ? parts : undefined;
}

function row(i18n: I18n, label: string, amount: string): BreakdownRow {
  return { label, amount, text: i18n.t('detail.breakdown.row', { label, amount }) };
}

function breakdownRows(b: FareBreakdown, locale: Locale, i18n: I18n): BreakdownRow[] {
  const money = (cents: number) => formatEuroCents(cents, locale);
  const label = (key: string) => i18n.t(`detail.breakdown.${key}`);
  const distance =
    b.distanceMinCents === b.distanceMaxCents
      ? money(b.distanceMinCents)
      : `${money(b.distanceMinCents)} – ${money(b.distanceMaxCents)}`;
  const rows = [
    row(i18n, label('base'), money(b.baseCents)),
    row(i18n, label('distance'), distance),
  ];
  if (b.alwaysSurchargesCents > 0) {
    rows.push(row(i18n, label('surcharges'), money(b.alwaysSurchargesCents)));
  }
  if (b.waitingMaxCents > 0) {
    const upTo = i18n.t('detail.breakdown.upTo', { amount: money(b.waitingMaxCents) });
    rows.push(row(i18n, label('waiting'), upTo));
  }
  const parts = b.baseCents + b.distanceMinCents + b.alwaysSurchargesCents;
  if (b.minimumFareCents > parts) {
    rows.push(row(i18n, label('minimumFare'), money(b.minimumFareCents)));
  }
  return rows;
}

export function describeOfferDetail(quote: Quote, locale: Locale, i18n: I18n): OfferDetailView {
  const isRange = quote.fare?.kind === 'RANGE';
  const provider = providerDisplayName(quote.providerId);
  const parts = isRange ? consistentBreakdown(quote) : undefined;
  return {
    provider,
    subtitle: productSubtitle(provider, quote.productName),
    product: quote.productName,
    price: formatFare(quote.fare, locale) ?? i18n.t('results.noPrice'),
    fareKind: quote.fare ? i18n.t(`results.kind.${quote.fare.kind}`) : null,
    breakdown: parts ? breakdownRows(parts, locale, i18n) : null,
    includedFactors: isRange ? factorList(i18n, 'detail.included') : [],
    excludedFactors: isRange
      ? factorList(i18n, parts ? 'detail.excludedWithBreakdown' : 'detail.excluded')
      : [],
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
