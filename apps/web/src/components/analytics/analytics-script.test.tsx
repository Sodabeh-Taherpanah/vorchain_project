import { afterEach, describe, expect, it, vi } from 'vitest';

import { AnalyticsScript } from './analytics-script.tsx';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('AnalyticsScript', () => {
  it('renders nothing on previews and local builds', () => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS_SCRIPT_ID', 'pa-test');
    vi.stubEnv('NEXT_PUBLIC_SITE_ENV', 'preview');
    expect(AnalyticsScript()).toBeNull();
  });

  it('renders nothing without a script id', () => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS_SCRIPT_ID', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_ENV', 'production');
    expect(AnalyticsScript()).toBeNull();
  });

  it('loads the proxied script after hydration, with the proxied event endpoint', () => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS_SCRIPT_ID', 'pa-test');
    vi.stubEnv('NEXT_PUBLIC_SITE_ENV', 'production');
    const tree = JSON.stringify(AnalyticsScript(), (_key, value: unknown) =>
      typeof value === 'function' ? undefined : value,
    );
    expect(tree).toContain('"src":"/ev/js/script.js"');
    expect(tree).toContain('"strategy":"afterInteractive"');
    expect(tree).toContain('endpoint:\\"/ev/api/event\\"');
    // Never a third-party origin in the page: the CSP stays 'self'.
    expect(tree).not.toContain('plausible.io');
  });
});
