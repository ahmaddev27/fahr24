import { describe, expect, it, vi, type Mock } from 'vitest';
import {
  LocationController,
  type LocationProvider,
  type PermissionStatus,
} from './locationController';

const coords = { lat: 52.52, lng: 13.405 };

function fakeProvider(
  permission: PermissionStatus,
  overrides: Partial<LocationProvider> = {},
): LocationProvider & { requestForegroundPermission: Mock } {
  return {
    requestForegroundPermission: vi.fn().mockResolvedValue(permission),
    getCurrentPosition: vi.fn().mockResolvedValue(coords),
    ...overrides,
  } as LocationProvider & { requestForegroundPermission: Mock };
}

describe('LocationController', () => {
  it('starts idle', () => {
    const controller = new LocationController({ provider: fakeProvider('granted') });
    expect(controller.getState()).toEqual({ status: 'idle' });
  });

  it('granted: exposes coordinates and notifies the callback', async () => {
    const onLocation = vi.fn();
    const provider = fakeProvider('granted');
    const controller = new LocationController({ provider, onLocation });
    const seen: string[] = [];
    controller.subscribe(() => seen.push(controller.getState().status));
    await controller.request();
    expect(seen).toEqual(['requesting', 'granted']);
    expect(controller.getState()).toEqual({ status: 'granted', coordinates: coords });
    expect(onLocation).toHaveBeenCalledWith(coords);
  });

  it.each(['denied', 'undetermined'] as const)(
    '%s: falls back without reading position',
    async (p) => {
      const provider = fakeProvider(p);
      const onLocation = vi.fn();
      const controller = new LocationController({ provider, onLocation });
      await controller.request();
      expect(controller.getState()).toEqual({ status: 'denied' });
      expect(provider.getCurrentPosition).not.toHaveBeenCalled();
      expect(onLocation).not.toHaveBeenCalled();
    },
  );

  it('position failure becomes error state', async () => {
    const provider = fakeProvider('granted', {
      getCurrentPosition: vi.fn().mockRejectedValue(new Error('lat 52.5 unavailable')),
    });
    const controller = new LocationController({ provider });
    await controller.request();
    expect(controller.getState()).toEqual({ status: 'error' });
  });

  it('permission request failure becomes error state', async () => {
    const provider = fakeProvider('granted', {
      requestForegroundPermission: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const controller = new LocationController({ provider });
    await controller.request();
    expect(controller.getState()).toEqual({ status: 'error' });
  });

  it('can retry after denial', async () => {
    const provider = fakeProvider('denied');
    const controller = new LocationController({ provider });
    await controller.request();
    provider.requestForegroundPermission.mockResolvedValue('granted');
    await controller.request();
    expect(controller.getState().status).toBe('granted');
  });

  it('ignores a second request while one is in flight', async () => {
    const provider = fakeProvider('granted');
    const controller = new LocationController({ provider });
    await Promise.all([controller.request(), controller.request()]);
    expect(provider.requestForegroundPermission).toHaveBeenCalledTimes(1);
  });

  it('reset drops an in-flight result', async () => {
    const onLocation = vi.fn();
    const controller = new LocationController({ provider: fakeProvider('granted'), onLocation });
    const pending = controller.request();
    controller.reset();
    await pending;
    expect(controller.getState()).toEqual({ status: 'idle' });
    expect(onLocation).not.toHaveBeenCalled();
  });
});
