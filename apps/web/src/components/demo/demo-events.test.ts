import { beforeEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('../../lib/analytics.ts', () => ({ track }));

beforeEach(() => {
  track.mockClear();
  vi.resetModules();
});

describe('trackDemoEvent', () => {
  it('forwards the event name alone', async () => {
    const { trackDemoEvent } = await import('./demo-events.ts');
    trackDemoEvent('demo_started');
    expect(track).toHaveBeenCalledExactlyOnceWith('demo_started');
  });

  it('counts each event once per page session', async () => {
    const { trackDemoEvent } = await import('./demo-events.ts');
    trackDemoEvent('demo_started');
    trackDemoEvent('demo_started');
    trackDemoEvent('demo_completed');
    trackDemoEvent('demo_completed');
    expect(track.mock.calls).toEqual([['demo_started'], ['demo_completed']]);
  });
});
