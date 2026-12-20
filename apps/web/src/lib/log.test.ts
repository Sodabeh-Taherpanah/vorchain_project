import { describe, expect, it } from 'vitest';

import { logLine } from './log';

describe('logLine', () => {
  it('writes one JSON object with time, level, message and fields', () => {
    const line = logLine('warn', 'slow', { ms: 12 }, () => new Date('2026-01-02T03:04:05.000Z'));
    expect(JSON.parse(line)).toEqual({
      time: '2026-01-02T03:04:05.000Z',
      level: 'warn',
      message: 'slow',
      ms: 12,
    });
    expect(line).not.toContain('\n');
  });
});
