export const DEFAULT_API_URL = 'http://localhost:3000';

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
  return value.replace(/\/+$/, '');
}

// The literal `process.env.EXPO_PUBLIC_*` access is required for Expo's build-time inlining.
export function getApiBaseUrl(): string {
  return parseApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);
}
