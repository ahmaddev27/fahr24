import { describe, expect, it } from 'vitest';
import { FakeTokenStore } from './fakes';
import { TokenSession } from './tokenSession';

const NOW = Date.parse('2026-12-16T10:00:00.000Z');
const fresh = { accessToken: 'tok', expiresAt: '2026-12-16T11:00:00.000Z' };

describe('TokenSession', () => {
  it('writes through the secure store and exposes the token in memory', async () => {
    const store = new FakeTokenStore();
    const session = new TokenSession(store, () => NOW);
    await session.save(fresh);
    expect(store.writes).toEqual([fresh]);
    expect(session.getAccessToken()).toBe('tok');
  });

  it('loads a valid stored token', async () => {
    const session = new TokenSession(new FakeTokenStore(fresh), () => NOW);
    expect(await session.load()).toBe('tok');
  });

  it('discards an expired token', async () => {
    const store = new FakeTokenStore({ accessToken: 'old', expiresAt: '2026-12-16T09:00:00.000Z' });
    const session = new TokenSession(store, () => NOW);
    expect(await session.load()).toBeNull();
    expect(store.stored).toBeNull();
  });

  it('clear removes memory and storage', async () => {
    const store = new FakeTokenStore(fresh);
    const session = new TokenSession(store, () => NOW);
    await session.load();
    await session.clear();
    expect(session.getAccessToken()).toBeNull();
    expect(store.stored).toBeNull();
  });
});
