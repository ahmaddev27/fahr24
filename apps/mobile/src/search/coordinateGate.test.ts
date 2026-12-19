import { describe, expect, it } from 'vitest';
import { canOfferManualCoordinates, showManualCoordinates } from './coordinateGate';

describe('manual coordinate gate', () => {
  it('never offers the toggle in production builds', () => {
    expect(canOfferManualCoordinates(false)).toBe(false);
    expect(showManualCoordinates({ isDev: false, enabled: true })).toBe(false);
  });

  it('offers the toggle in development builds', () => {
    expect(canOfferManualCoordinates(true)).toBe(true);
  });

  it('shows the inputs in development only after the toggle is on', () => {
    expect(showManualCoordinates({ isDev: true, enabled: false })).toBe(false);
    expect(showManualCoordinates({ isDev: true, enabled: true })).toBe(true);
  });
});
