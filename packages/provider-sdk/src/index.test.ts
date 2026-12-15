import { describe, it, expect } from 'vitest';
import { PROVIDER_SDK_PACKAGE } from './index';

describe('@fahr24/provider-sdk', () => {
  it('exposes its package id', () => {
    expect(PROVIDER_SDK_PACKAGE).toBe('@fahr24/provider-sdk');
  });
});
