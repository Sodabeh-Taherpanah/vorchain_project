/**
 * Fixed-window rate limiter, in memory. One container serves the site (ADR-0006), so no shared
 * store is needed; a restart only resets the counters. Keys are opaque (callers pass a hash, never
 * a raw IP), and expired entries are pruned so the map cannot grow without bound.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Counts one attempt for `key`. @returns false once the key is over its limit in this window. */
  allow(key: string, now: number): boolean {
    this.prune(now);
    const entry = this.hits.get(key);
    if (entry === undefined) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= this.limit;
  }

  private prune(now: number): void {
    for (const [key, entry] of this.hits) if (entry.resetAt <= now) this.hits.delete(key);
  }
}
