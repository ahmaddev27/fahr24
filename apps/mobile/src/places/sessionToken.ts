const HEX = '0123456789abcdef';

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  const cryptoApi = (
    globalThis as { crypto?: { getRandomValues<T extends Uint8Array>(array: T): T } }
  ).crypto;
  if (cryptoApi?.getRandomValues) return cryptoApi.getRandomValues(bytes);
  // Fallback for runtimes without Web Crypto. Tokens only group billing sessions; they are not secrets.
  for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return bytes;
}

/** Opaque Google Places billing session id (UUID v4 shape). Unrelated to any ride-platform auth. */
export function generateSessionToken(): string {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => HEX[b >> 4]! + HEX[b & 15]!).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
