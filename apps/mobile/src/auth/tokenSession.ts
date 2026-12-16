import type { StoredToken, TokenStore } from './ports';

/**
 * Holds the access token in memory (for the API clients) and mirrors it to the secure store.
 * The token value is never logged; expired tokens are discarded on load.
 */
export class TokenSession {
  private token: string | null = null;

  constructor(
    private readonly store: TokenStore,
    private readonly now: () => number = Date.now,
  ) {}

  getAccessToken = (): string | null => this.token;

  async load(): Promise<string | null> {
    const stored = await this.store.read();
    if (!stored || Date.parse(stored.expiresAt) <= this.now()) {
      await this.clear();
      return null;
    }
    this.token = stored.accessToken;
    return this.token;
  }

  async save(token: StoredToken): Promise<void> {
    await this.store.write(token);
    this.token = token.accessToken;
  }

  async clear(): Promise<void> {
    this.token = null;
    await this.store.clear();
  }
}
