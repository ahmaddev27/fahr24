import type { Quote } from '@fahr24/contracts';
import { safeExternalUrl } from './safeExternalUrl';

export type LaunchPlatform = 'ios' | 'android' | 'web';

/**
 * Order in which to try a provider: the quote's booking link first (a universal link opens the app,
 * otherwise the provider's web page), then the platform's store page. Every url must pass
 * safeExternalUrl, so a tampered quote cannot open anything but https.
 */
export function launchPlan(quote: Quote, platform: LaunchPlatform): string[] {
  const store = platform === 'web' ? null : (quote.appStoreUrls?.[platform] ?? null);
  const urls = [safeExternalUrl(quote.bookingUrl), safeExternalUrl(store)];
  return urls.filter((url, i): url is string => url !== null && urls.indexOf(url) === i);
}

/** Opens the first url the platform accepts. Returns it, or null when none opens. */
export async function openFirstAvailable(
  urls: readonly string[],
  open: (url: string) => Promise<unknown>,
): Promise<string | null> {
  for (const url of urls) {
    try {
      await open(url);
      return url;
    } catch {
      // Try the next fallback; the url itself is never logged.
    }
  }
  return null;
}
