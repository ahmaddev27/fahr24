export const DEFAULT_API_URL = 'http://localhost:3000';

const CLEARTEXT_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '[::1]']);

/** Validates and normalises the API base URL; throws without echoing the raw value. */
export function parseApiBaseUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_API_URL;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('EXPO_PUBLIC_API_URL is not a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('EXPO_PUBLIC_API_URL must use http or https');
  }
  if (url.protocol === 'http:' && !CLEARTEXT_DEV_HOSTS.has(url.hostname)) {
    throw new Error(
      'EXPO_PUBLIC_API_URL must use https unless it targets a local development host',
    );
  }
  return value.replace(/\/+$/, '');
}

// The literal `process.env.EXPO_PUBLIC_*` access is required for Expo's build-time inlining.
export function getApiBaseUrl(): string {
  return parseApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);
}
