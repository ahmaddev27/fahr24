import { describe, expect, it, vi } from 'vitest';
import { announceOnIos, createAnnouncer } from './announcePolicy';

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

describe('createAnnouncer', () => {
  it('announces the same message again for a new event nonce', () => {
    const speak = vi.fn();
    const announcer = createAnnouncer('ios', speak);
    announcer.announce('Copied', 1);
    announcer.announce('Copied', 2);
    expect(speak).toHaveBeenCalledTimes(2);
  });

  it('does not repeat for the same event on an unrelated re-render', () => {
    const speak = vi.fn();
    const announcer = createAnnouncer('ios', speak);
    announcer.announce('Copied', 1);
    announcer.announce('Copied', 1);
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('announces again after the message was cleared', () => {
    const speak = vi.fn();
    const announcer = createAnnouncer('ios', speak);
    announcer.announce('Loading', 0);
    announcer.announce(null, 0);
    announcer.announce('Loading', 0);
    expect(speak).toHaveBeenCalledTimes(2);
  });

  it('stays silent on Android', () => {
    const speak = vi.fn();
    createAnnouncer('android', speak).announce('Copied', 1);
    expect(speak).not.toHaveBeenCalled();
  });
});
