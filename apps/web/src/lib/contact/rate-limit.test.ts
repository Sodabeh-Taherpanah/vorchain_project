import { describe, expect, it } from 'vitest';

import { RateLimiter } from './rate-limit.ts';

describe('RateLimiter', () => {
  it('allows up to the limit per key, then blocks', () => {
    const limiter = new RateLimiter(2, 1000);
    expect([1, 2, 3].map(() => limiter.allow('a', 0))).toEqual([true, true, false]);
  });

  it('counts keys separately', () => {
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('b', 0)).toBe(true);
    expect(limiter.allow('a', 1)).toBe(false);
  });

  it('starts a fresh window once the old one has expired', () => {
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('a', 999)).toBe(false);
    expect(limiter.allow('a', 1000)).toBe(true);
  });
});
