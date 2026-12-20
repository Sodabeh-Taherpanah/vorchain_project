import { describe, expect, it } from 'vitest';

import {
  makeScale,
  niceTicks,
  seriesToPath,
  shortfallPath,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './chart-geometry.ts';

describe('niceTicks', () => {
  it.each([
    [0, 100, [0, 50, 100]],
    [0, 90, [0, 50]],
    [-30, 120, [0, 50, 100]],
  ])('covers %d..%d with round values', (min, max, expected) => {
    expect(niceTicks(min, max)).toEqual(expected);
  });

  it('returns the single value for an empty range', () => {
    expect(niceTicks(5, 5)).toEqual([5]);
  });
});

describe('makeScale', () => {
  const scale = makeScale(4, [100, 40, -20, -60]);

  it('maps the first day to the left edge and the day after the last to the right edge', () => {
    expect(scale.x(0)).toBe(scale.left);
    expect(scale.x(4)).toBe(scale.right);
  });

  it('keeps 0 inside the plot and puts higher stock higher up (smaller y)', () => {
    expect(scale.y(0)).toBeGreaterThan(scale.top);
    expect(scale.y(0)).toBeLessThan(scale.bottom);
    expect(scale.y(100)).toBeLessThan(scale.y(0));
    expect(scale.y(-60)).toBeGreaterThan(scale.y(0));
  });

  it('stays inside the viewBox', () => {
    expect(scale.right).toBeLessThanOrEqual(VIEW_WIDTH);
    expect(scale.bottom).toBeLessThanOrEqual(VIEW_HEIGHT);
  });

  it('puts the baseline at 0 when stock never goes negative', () => {
    const positive = makeScale(2, [10, 20]);
    expect(positive.y(0)).toBe(positive.bottom);
  });

  it('survives an all-zero series', () => {
    expect(() => makeScale(2, [0, 0])).not.toThrow();
  });
});

describe('seriesToPath', () => {
  const scale = makeScale(3, [10, 0, -10]);

  it('holds each value until the next day starts (step-after)', () => {
    expect(seriesToPath([10, 0, -10], scale)).toBe(
      `M${String(scale.x(0))} ${String(scale.y(10))}H${String(scale.x(1))}V${String(scale.y(0))}H${String(scale.x(2))}V${String(scale.y(-10))}H${String(scale.right)}`,
    );
  });

  it('is empty without data', () => {
    expect(seriesToPath([], scale)).toBe('');
  });
});

describe('shortfallPath', () => {
  const scale = makeScale(3, [10, -5, -10]);

  it('shades only days with negative stock, one block per day', () => {
    const d = shortfallPath([10, -5, -10], scale);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(d).toContain(
      `M${String(scale.x(1))} ${String(scale.y(0))}H${String(scale.x(2))}V${String(scale.y(-5))}`,
    );
  });

  it('is empty when stock never goes below 0', () => {
    expect(shortfallPath([10, 5, 0], scale)).toBe('');
  });
});
