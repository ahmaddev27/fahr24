import { describe, it, expect } from 'vitest';
import { DEFAULT_API_URL, parseApiBaseUrl } from './env';

describe('parseApiBaseUrl', () => {
  it('falls back to the dev default when unset or blank', () => {
    expect(parseApiBaseUrl(undefined)).toBe(DEFAULT_API_URL);
    expect(parseApiBaseUrl('   ')).toBe(DEFAULT_API_URL);
  });

  it('accepts http and https and strips trailing slashes', () => {
    expect(parseApiBaseUrl('https://api.fahr24.de//')).toBe('https://api.fahr24.de');
    expect(parseApiBaseUrl('http://10.0.2.2:3000')).toBe('http://10.0.2.2:3000');
  });

  it('rejects invalid URLs and other protocols without leaking the value', () => {
    expect(() => parseApiBaseUrl('not a url')).toThrow('not a valid URL');
    expect(() => parseApiBaseUrl('ftp://host')).toThrow('http or https');
  });
});
