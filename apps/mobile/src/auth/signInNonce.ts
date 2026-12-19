import * as Crypto from 'expo-crypto';
import type { SignInNonce } from './ports';

const NONCE_BYTES = 32;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** 256 bits from the platform CSPRNG, hex encoded (64 chars, within the API's 32 to 128 bound). */
export async function createSignInNonce(): Promise<SignInNonce> {
  const raw = toHex(await Crypto.getRandomBytesAsync(NONCE_BYTES));
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw, {
    encoding: Crypto.CryptoEncoding.HEX,
  });
  return { raw, hashed };
}
