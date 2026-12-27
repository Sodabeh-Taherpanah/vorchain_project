import { z } from 'zod';

/**
 * Same-origin paths of the analytics proxy (ADR-0012). Neither contains "stats", "analytics" or
 * "plausible": Plausible's own guide warns that blocklists match such names.
 */
export const ANALYTICS_PATHS = { script: '/ev/js/script.js', event: '/ev/api/event' } as const;

const UPSTREAM = 'https://plausible.io';

// The id of the per-site script Plausible shows under "Site installation" (`.../js/<id>.js`).
const scriptId = z.string().regex(/^[A-Za-z0-9_-]+$/u, 'letters, digits, "-" and "_" only');

export interface AnalyticsConfig {
  readonly scriptPath: string;
  readonly eventPath: string;
  /** Where the proxy forwards to. */
  readonly upstream: { readonly script: string; readonly event: string };
}

/**
 * Analytics are on only for the real production site that has a script id. Previews and local
 * builds return `null`, so they never load a script or send an event (spec §1, ADR-0012). An
 * empty value counts as unset; a malformed id throws, so a typo fails the build.
 *
 * @throws z.ZodError for a malformed script id.
 */
export function readAnalyticsConfig(
  env: Readonly<Record<string, string | undefined>>,
): AnalyticsConfig | null {
  const raw = env.NEXT_PUBLIC_ANALYTICS_SCRIPT_ID;
  // `production` mirrors NEXT_PUBLIC_SITE_ENV in lib/site-url.ts; this file is also loaded by
  // next.config.ts, where it must stay free of the app's `@/` and `.ts`-suffixed imports.
  if (raw === undefined || raw === '' || env.NEXT_PUBLIC_SITE_ENV !== 'production') return null;
  const id = scriptId.parse(raw);
  return {
    scriptPath: ANALYTICS_PATHS.script,
    eventPath: ANALYTICS_PATHS.event,
    upstream: { script: `${UPSTREAM}/js/${id}.js`, event: `${UPSTREAM}/api/event` },
  };
}
