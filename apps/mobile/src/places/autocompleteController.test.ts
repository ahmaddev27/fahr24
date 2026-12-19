import { PlacesSessionToken } from '@fahr24/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlacesClient } from '../api/places';
import { AutocompleteController } from './autocompleteController';
import { generateSessionToken } from './sessionToken';

const prediction = { placeId: 'p1', description: 'Alexanderplatz, Berlin' };
const location = { lat: 52.52, lng: 13.405 };

function fakeClient(overrides: Partial<PlacesClient> = {}): PlacesClient {
  return {
    autocomplete: vi.fn().mockResolvedValue({ status: 'success', predictions: [prediction] }),
    placeDetails: vi.fn().mockResolvedValue({ status: 'success', location }),
    ...overrides,
  };
}

function setup(client: PlacesClient) {
  let n = 0;
  const onSelect = vi.fn();
  const onClear = vi.fn();
  const controller = new AutocompleteController({
    client,
    onSelect,
    onClear,
    createToken: () => `token-${(n += 1)}-abcdefgh`,
  });
  return { controller, onSelect, onClear };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('debounce', () => {
  it('queries once, 300ms after the last keystroke', async () => {
    const client = fakeClient();
    const { controller } = setup(client);
    controller.setQuery('Ale');
    await vi.advanceTimersByTimeAsync(200);
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(299);
    expect(client.autocomplete).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(client.autocomplete).toHaveBeenCalledTimes(1);
    expect(client.autocomplete).toHaveBeenCalledWith({
      query: 'Alex',
      sessionToken: 'token-1-abcdefgh',
    });
    expect(controller.getState().status).toBe('success');
  });

  it('does not query for blank input', async () => {
    const client = fakeClient();
    const { controller } = setup(client);
    controller.setQuery('   ');
    await vi.advanceTimersByTimeAsync(1000);
    expect(client.autocomplete).not.toHaveBeenCalled();
    expect(controller.getState().status).toBe('idle');
  });

  it('drops a stale response when the user kept typing', async () => {
    let resolveFirst: (v: unknown) => void = () => undefined;
    const autocomplete = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      .mockResolvedValue({ status: 'empty' });
    const { controller } = setup(fakeClient({ autocomplete }));
    controller.setQuery('a');
    await vi.advanceTimersByTimeAsync(300);
    controller.setQuery('ab');
    await vi.advanceTimersByTimeAsync(300);
    resolveFirst({ status: 'success', predictions: [prediction] });
    await vi.advanceTimersByTimeAsync(0);
    expect(controller.getState().status).toBe('empty');
    expect(controller.getState().predictions).toEqual([]);
  });
});

describe('session token lifecycle', () => {
  it('reuses one token across keystrokes of a session', async () => {
    const client = fakeClient();
    const { controller } = setup(client);
    controller.setQuery('A');
    await vi.advanceTimersByTimeAsync(300);
    controller.setQuery('Al');
    await vi.advanceTimersByTimeAsync(300);
    const tokens = vi.mocked(client.autocomplete).mock.calls.map(([r]) => r.sessionToken);
    expect(tokens).toEqual(['token-1-abcdefgh', 'token-1-abcdefgh']);
  });

  it('uses the same token for details, then rotates for the next query', async () => {
    const client = fakeClient();
    const { controller } = setup(client);
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    await controller.select(prediction);
    expect(client.placeDetails).toHaveBeenCalledWith({
      placeId: 'p1',
      sessionToken: 'token-1-abcdefgh',
    });
    controller.setQuery('Hbf');
    await vi.advanceTimersByTimeAsync(300);
    expect(vi.mocked(client.autocomplete).mock.calls.at(-1)?.[0].sessionToken).toBe(
      'token-2-abcdefgh',
    );
  });

  it('keeps the token when details fails so a retry stays in the session', async () => {
    const placeDetails = vi
      .fn()
      .mockResolvedValueOnce({ status: 'error', kind: 'server' })
      .mockResolvedValueOnce({ status: 'success', location });
    const { controller, onSelect } = setup(fakeClient({ placeDetails }));
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    await controller.select(prediction);
    expect(controller.getState()).toMatchObject({
      status: 'error',
      errorKind: 'server',
      resolving: false,
    });
    expect(onSelect).not.toHaveBeenCalled();
    await controller.select(prediction);
    expect(placeDetails.mock.calls.map(([r]) => r.sessionToken)).toEqual([
      'token-1-abcdefgh',
      'token-1-abcdefgh',
    ]);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe('selection', () => {
  it('maps autocomplete to details to coordinates and notifies the parent', async () => {
    const { controller, onSelect } = setup(fakeClient());
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    await controller.select(prediction);
    expect(onSelect).toHaveBeenCalledWith({ ...prediction, location });
    const state = controller.getState();
    expect(state.selected?.location).toEqual(location);
    expect(state.query).toBe(prediction.description);
    expect(state.predictions).toEqual([]);
  });

  it('clears the selection when the user edits the text afterwards', async () => {
    const { controller, onClear } = setup(fakeClient());
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    await controller.select(prediction);
    controller.setQuery('Alexa');
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(controller.getState().selected).toBeNull();
  });
});

describe('empty and error states', () => {
  it('reports empty results', async () => {
    const { controller } = setup(
      fakeClient({ autocomplete: vi.fn().mockResolvedValue({ status: 'empty' }) }),
    );
    controller.setQuery('zzzz');
    await vi.advanceTimersByTimeAsync(300);
    expect(controller.getState().status).toBe('empty');
  });

  it('reports autocomplete errors with their kind', async () => {
    const autocomplete = vi.fn().mockResolvedValue({ status: 'error', kind: 'timeout' });
    const { controller } = setup(fakeClient({ autocomplete }));
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    expect(controller.getState()).toMatchObject({ status: 'error', errorKind: 'timeout' });
  });

  it('shows loading while the debounce is pending', () => {
    const { controller } = setup(fakeClient());
    controller.setQuery('Alex');
    expect(controller.getState().status).toBe('loading');
  });
});

describe('prefill', () => {
  it('shows a resolved place without onSelect and clears via onClear when edited', () => {
    const { controller, onSelect, onClear } = setup(fakeClient());
    const place = { placeId: 'favorite', description: 'Home', location: { lat: 1, lng: 2 } };
    controller.prefill(place);
    expect(controller.getState()).toMatchObject({ query: 'Home', selected: place, status: 'idle' });
    expect(onSelect).not.toHaveBeenCalled();
    controller.setQuery('Hom');
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

describe('generateSessionToken', () => {
  it('produces unique tokens accepted by the contract', () => {
    const a = generateSessionToken();
    expect(PlacesSessionToken.safeParse(a).success).toBe(true);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(generateSessionToken()).not.toBe(a);
  });
});

describe('retry', () => {
  it('re-runs a failed autocomplete search with the same session token', async () => {
    const autocomplete = vi
      .fn()
      .mockResolvedValueOnce({ status: 'error', kind: 'network' })
      .mockResolvedValueOnce({ status: 'success', predictions: [prediction] });
    const { controller } = setup(fakeClient({ autocomplete }));
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    expect(controller.getState()).toMatchObject({ status: 'error', errorKind: 'network' });
    await controller.retry();
    expect(autocomplete).toHaveBeenLastCalledWith({
      query: 'Alex',
      sessionToken: 'token-1-abcdefgh',
    });
    expect(controller.getState()).toMatchObject({ status: 'success', errorKind: null });
  });

  it('re-resolves the picked prediction after a failed details call', async () => {
    const placeDetails = vi
      .fn()
      .mockResolvedValueOnce({ status: 'error', kind: 'timeout' })
      .mockResolvedValueOnce({ status: 'success', location });
    const { controller, onSelect } = setup(fakeClient({ placeDetails }));
    controller.setQuery('Alex');
    await vi.advanceTimersByTimeAsync(300);
    await controller.select(prediction);
    expect(controller.getState().status).toBe('error');
    await controller.retry();
    expect(placeDetails).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(controller.getState().selected).not.toBeNull();
  });

  it('does nothing when there is no error', async () => {
    const client = fakeClient();
    const { controller } = setup(client);
    await controller.retry();
    expect(client.autocomplete).not.toHaveBeenCalled();
  });
});
