import { afterEach, describe, expect, it, vi } from 'vitest';

import { track } from './analytics.ts';

afterEach(() => {
  delete window.plausible;
});

describe('track', () => {
  it('does nothing when the analytics script is not on the page', () => {
    expect(() => {
      track('demo_started');
    }).not.toThrow();
  });

  it.each(['demo_started', 'demo_completed', 'contact_submitted'] as const)(
    'passes only the event name for %s',
    (event) => {
      const plausible = vi.fn();
      window.plausible = plausible;
      track(event);
      expect(plausible).toHaveBeenCalledExactlyOnceWith(event);
    },
  );

  it('accepts only the three funnel events and no properties (checked by the compiler)', () => {
    const neverCalled = () => {
      // @ts-expect-error an unknown event name is a type error
      track('file_uploaded');
      // @ts-expect-error a second argument (properties) is a type error
      track('demo_started', { rows: 3 });
    };
    expect(neverCalled).toBeTypeOf('function');
  });
});
