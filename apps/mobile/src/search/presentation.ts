import type { Fare, Quote } from '@fahr24/contracts';
import type { I18n } from 'i18n-js';
import type { Locale } from '../i18n/messages';
import { providerDisplayName } from './providerNames';
import { kindLabelKey } from './sorting';

export function formatEuroCents(cents: number, locale: Locale): string {
  const euros = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, '0');
  const grouped = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, locale === 'de' ? '.' : ',');
  return locale === 'de' ? `${grouped},${rest} €` : `€${grouped}.${rest}`;
}

/** Returns null when there is no fare, so callers show "no price" instead of inventing one. */
export function formatFare(fare: Fare | null, locale: Locale): string | null {
  if (!fare) return null;
  const min = formatEuroCents(fare.minAmountCents, locale);
  if (fare.minAmountCents === fare.maxAmountCents) return min;
  return `${min} – ${formatEuroCents(fare.maxAmountCents, locale)}`;
}

export function formatRetrievedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

export function hasDemoData(options: readonly Pick<Quote, 'source'>[]): boolean {
  return options.some((option) => option.source === 'DEMO');
}

export interface QuoteView {
  key: string;
  provider: string;
  /** The product name, or null when it only repeats the provider name. */
  subtitle: string | null;
  product: string;
  kind: string | null;
  price: string;
  eta: string;
  availability: string;
  /** Short value for the card's Verfügbarkeit row. UNKNOWN stays unknown. */
  availabilityValue: string;
  source: string;
  retrievedAt: string;
  /** One spoken summary of the whole card instead of many text fragments. */
  accessibilityLabel: string;
}

export function productSubtitle(provider: string, productName: string): string | null {
  return productName.trim().toLowerCase() === provider.toLowerCase() ? null : productName;
}

export function describeQuote(quote: Quote, locale: Locale, i18n: I18n): QuoteView {
  const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
  const price = formatFare(quote.fare, locale);
  const kindKey = kindLabelKey(quote);
  const provider = providerDisplayName(quote.providerId);
  const view = {
    key: quote.quoteId,
    provider,
    subtitle: productSubtitle(provider, quote.productName),
    product: quote.productName,
    kind: kindKey ? t(kindKey) : null,
    price: price ?? t('results.noPrice'),
    eta:
      quote.pickupEtaMinutes === null
        ? t('results.etaUnavailable')
        : t('results.etaMinutes', { count: quote.pickupEtaMinutes }),
    availability: t(`results.availability.${quote.availability}`),
    availabilityValue: t(`results.availabilityValue.${quote.availability}`),
    source: t(`results.source.${quote.source}`),
    retrievedAt: formatRetrievedAt(quote.retrievedAt),
  };
  return {
    ...view,
    accessibilityLabel: quoteAccessibilityLabel(view, quote.pickupEtaMinutes === null, t),
  };
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

function quoteAccessibilityLabel(
  view: Omit<QuoteView, 'accessibilityLabel'>,
  etaMissing: boolean,
  t: Translate,
): string {
  return [
    view.provider,
    view.subtitle,
    view.price,
    view.kind,
    etaMissing ? t('results.quote.etaNone') : t('results.quote.eta', { eta: view.eta }),
    view.availability,
    t('results.quote.source', { source: view.source }),
    t('results.quote.retrieved', { at: view.retrievedAt }),
  ]
    .filter((part): part is string => part !== null)
    .join(', ');
}
