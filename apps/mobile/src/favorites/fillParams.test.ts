import { describe, expect, it } from 'vitest';
import { parseFillParams, toFillParams } from './fillParams';

const fill = { address: 'Home', coordinates: { lat: 52.5, lng: 13.4 } };

describe('fill params', () => {
  it('round-trips target, coordinates and address', () => {
    const params = toFillParams('pickup', fill, 1);
    expect(parseFillParams(params)).toEqual({ ...fill, target: 'pickup', at: '1' });
  });

  it('rejects a missing target, bad coordinates and out-of-range values', () => {
    expect(parseFillParams({})).toBeNull();
    expect(parseFillParams({ ...toFillParams('pickup', fill, 1), fillTarget: 'x' })).toBeNull();
    expect(parseFillParams({ ...toFillParams('pickup', fill, 1), fillLat: 'abc' })).toBeNull();
    expect(parseFillParams({ ...toFillParams('pickup', fill, 1), fillLat: '91' })).toBeNull();
    expect(parseFillParams({ ...toFillParams('pickup', fill, 1), fillLng: '' })).toBeNull();
  });
});
