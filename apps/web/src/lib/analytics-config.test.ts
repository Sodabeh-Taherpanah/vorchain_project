import { describe, expect, it } from 'vitest';

import { ANALYTICS_PATHS, readAnalyticsConfig } from './analytics-config.ts';

const PROD = { NEXT_PUBLIC_SITE_ENV: 'production', NEXT_PUBLIC_ANALYTICS_SCRIPT_ID: 'pa-AbC_123' };

describe('readAnalyticsConfig', () => {
  it('is off without a script id, also in production', () => {
    expect(readAnalyticsConfig({ NEXT_PUBLIC_SITE_ENV: 'production' })).toBeNull();
    expect(readAnalyticsConfig({ ...PROD, NEXT_PUBLIC_ANALYTICS_SCRIPT_ID: '' })).toBeNull();
  });

  it.each([undefined, 'preview'])('is off outside production (%s), even with an id', (siteEnv) => {
    expect(readAnalyticsConfig({ ...PROD, NEXT_PUBLIC_SITE_ENV: siteEnv })).toBeNull();
  });

  it('proxies the script and the events through the site itself', () => {
    expect(readAnalyticsConfig(PROD)).toEqual({
      scriptPath: ANALYTICS_PATHS.script,
      eventPath: ANALYTICS_PATHS.event,
      upstream: {
        script: 'https://plausible.io/js/pa-AbC_123.js',
        event: 'https://plausible.io/api/event',
      },
    });
  });

  it('keeps blocklist-prone words out of the public paths', () => {
    for (const path of Object.values(ANALYTICS_PATHS)) {
      expect(path).not.toMatch(/stats|analytics|plausible/iu);
    }
  });

  it.each(['pa-x/../../evil', 'a b', 'x.js?y=1', 'https://evil.example/x'])(
    'rejects a script id that could redirect the proxy (%s)',
    (id) => {
      expect(() => readAnalyticsConfig({ ...PROD, NEXT_PUBLIC_ANALYTICS_SCRIPT_ID: id })).toThrow();
    },
  );
});
