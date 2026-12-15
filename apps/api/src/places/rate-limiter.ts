export interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  now?: () => number;
}

interface Window {
  start: number;
  count: number;
}

/** In-memory fixed-window limiter. Expired windows are swept so memory stays bounded. */
export class FixedWindowRateLimiter {
  private readonly windows = new Map<string, Window>();
  private readonly now: () => number;

  constructor(private readonly options: RateLimitOptions) {
    this.now = options.now ?? Date.now;
  }

  /** Returns true when the request is allowed and counts it. */
  tryConsume(key: string): boolean {
    const now = this.now();
    this.sweep(now);
    const current = this.windows.get(key);
    if (!current) {
      this.windows.set(key, { start: now, count: 1 });
      return true;
    }
    if (current.count >= this.options.maxRequests) return false;
    current.count += 1;
    return true;
  }

  private sweep(now: number): void {
    for (const [key, w] of this.windows) {
      if (now - w.start >= this.options.windowMs) this.windows.delete(key);
    }
  }
}
