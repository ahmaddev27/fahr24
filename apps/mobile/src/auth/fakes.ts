import type { StoredToken, TokenStore } from './ports';

/** In-memory TokenStore for offline tests. */
export class FakeTokenStore implements TokenStore {
  writes: StoredToken[] = [];
  constructor(public stored: StoredToken | null = null) {}
  async read() {
    return this.stored;
  }
  async write(token: StoredToken) {
    this.writes.push(token);
    this.stored = token;
  }
  async clear() {
    this.stored = null;
  }
}
