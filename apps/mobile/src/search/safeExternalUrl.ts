/** https, then a host without userinfo (`https://trusted@evil.example`), then an optional path. No `URL` class: Hermes support is partial. */
const SAFE_HTTPS_URL = /^https:\/\/[^\s/@?#]+(?:[/?#]\S*)?$/i;

/**
 * Only https links may leave the app. A quote can arrive through a deep link (`fahr24://offer?quote=`),
 * so its URLs are untrusted input: javascript:, intent:, tel:, file:, custom schemes and plain http are dropped.
 */
export function safeExternalUrl(url: string | null | undefined): string | null {
  return url && SAFE_HTTPS_URL.test(url) ? url : null;
}
