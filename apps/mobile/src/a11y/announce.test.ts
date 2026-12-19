import { describe, expect, it, vi } from 'vitest';
import { announceOnIos } from './announcePolicy';

describe('announceOnIos', () => {
  it('announces on iOS only; Android uses accessibilityLiveRegion', () => {
    const speak = vi.fn();
    announceOnIos('ios', 'Loading', speak);
    announceOnIos('android', 'Loading', speak);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledWith('Loading');
  });

  it('ignores empty messages', () => {
    const speak = vi.fn();
    announceOnIos('ios', '', speak);
    announceOnIos('ios', null, speak);
    expect(speak).not.toHaveBeenCalled();
  });
});
