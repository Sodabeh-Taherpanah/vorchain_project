import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import createNextIntlPlugin from 'next-intl/plugin';

import { readAnalyticsConfig } from './src/lib/analytics-config';
import { readMailEnv } from './src/lib/contact/env';
import { securityHeaders } from './src/lib/security-headers';

// Registers `src/i18n/request.ts` as the next-intl request config (ADR-0004).
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Same build runs on the host and in the GHCR container image (ADR-0004, ADR-0006).
  output: 'standalone',
  // Internal packages are consumed as TypeScript source (ADR-0002).
  transpilePackages: [
    '@vorchain/engine',
    '@vorchain/parsers',
    '@vorchain/sample-data',
    '@vorchain/ui',
  ],
  poweredByHeader: false,
  reactStrictMode: true,
  // Same-origin proxy for the cookieless analytics script and its events (ADR-0012), so the CSP
  // stays `'self'` and blockers see first-party requests. Empty unless analytics are configured.
  rewrites: () => {
    const analytics = readAnalyticsConfig(process.env);
    return Promise.resolve(
      analytics === null
        ? []
        : [
            { source: analytics.scriptPath, destination: analytics.upstream.script },
            { source: analytics.eventPath, destination: analytics.upstream.event },
          ],
    );
  },
  // `next dev` needs eval for hot reload, so the CSP applies to production builds only; the e2e
  // suite runs `next start` and so tests the real policy.
  headers: () => Promise.resolve(process.env.NODE_ENV === 'production' ? securityHeaders() : []),
  // Project rules live in the root AGENTS.md; stop `next dev` from writing its own AGENTS.md and
  // CLAUDE.md into apps/web.
  agentRules: false,
  experimental: {
    // `src/app/global-not-found.tsx` answers URLs outside any locale (e.g. `/missing.png`) with a
    // branded 404, because the root layout lives in `[locale]` (ADR-0004).
    globalNotFound: true,
  },
};

// A broken mail setup (e.g. MAIL_TRANSPORT=brevo without a key) must fail the production build, not
// a visitor's request (P1-25). Unset values fall back to the console transport.
function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    readMailEnv(process.env);
    readAnalyticsConfig(process.env);
  }
  return withNextIntl(nextConfig);
}

export default config;
