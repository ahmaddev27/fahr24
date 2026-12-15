import { describe, it, expect } from 'vitest';
import { COMPARISON_ENGINE_PACKAGE } from './index';

describe('@fahr24/comparison-engine', () => {
  it('exposes its package id', () => {
    expect(COMPARISON_ENGINE_PACKAGE).toBe('@fahr24/comparison-engine');
  });
});
