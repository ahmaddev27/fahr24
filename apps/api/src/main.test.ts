import { describe, it, expect } from 'vitest';
import { API_APP } from './main';

describe('@fahr24/api', () => {
  it('exposes its package id', () => {
    expect(API_APP).toBe('@fahr24/api');
  });
});
