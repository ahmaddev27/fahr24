import { describe, it, expect } from 'vitest';
import { CONTRACTS_PACKAGE } from './index';

describe('@fahr24/contracts', () => {
  it('exposes its package id', () => {
    expect(CONTRACTS_PACKAGE).toBe('@fahr24/contracts');
  });
});
