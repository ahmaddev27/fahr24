import { describe, expect, it, vi } from 'vitest';
import { SocialLoginRequest } from '@fahr24/contracts';

const digestStringAsync = vi.hoisted(() =>
  vi.fn(async (_algorithm: string, value: string) => 'digest-of-' + value),
);

vi.mock('expo-crypto', () => ({
  getRandomBytesAsync: async (n: number) =>
    Uint8Array.from({ length: n }, () => Math.random() * 256),
  digestStringAsync,
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { HEX: 'hex' },
}));

import { createSignInNonce } from './signInNonce';

describe('createSignInNonce', () => {
  it('returns a raw nonce the API accepts and its SHA-256 hex digest', async () => {
    const { raw, hashed } = await createSignInNonce();
    expect(SocialLoginRequest.shape.nonce.safeParse(raw).success).toBe(true);
    expect(digestStringAsync).toHaveBeenCalledWith('SHA-256', raw, { encoding: 'hex' });
    expect(hashed).toBe('digest-of-' + raw);
  });

  it('is fresh on every call', async () => {
    const [a, b] = [await createSignInNonce(), await createSignInNonce()];
    expect(a.raw).not.toBe(b.raw);
  });
});
