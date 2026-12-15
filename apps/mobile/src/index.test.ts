import { describe, it, expect } from 'vitest';
import { MOBILE_APP } from './index';

describe('@fahr24/mobile', () => {
  it('exposes its package id', () => {
    expect(MOBILE_APP).toBe('@fahr24/mobile');
  });
});
