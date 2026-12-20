import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z
    .url({ protocol: /^https?$/ })
    .default('http://localhost:3000')
    // Canonical URLs are built as `origin + path`, so a trailing slash or path would double up.
    .transform((value) => new URL(value).origin),
  // Search engines may index only the real production site; previews and local builds stay hidden.
  NEXT_PUBLIC_SITE_ENV: z.enum(['production', 'preview']).default('preview'),
});

export interface SiteEnv {
  /** Public origin without a trailing slash, e.g. `https://vorchain.de`. */
  readonly origin: string;
  readonly indexable: boolean;
}

/**
 * Reads and validates the build-time site settings (zod at the boundary, AGENTS.md §2).
 * An empty value counts as unset, because `.env.example` and Docker pass empty strings.
 *
 * @throws z.ZodError on a malformed URL or unknown environment, so a bad deploy fails its build.
 */
export function readSiteEnv(env: Readonly<Record<string, string | undefined>>): SiteEnv {
  const clean = (value: string | undefined) =>
    value === undefined || value === '' ? undefined : value;
  const parsed = envSchema.parse({
    NEXT_PUBLIC_SITE_URL: clean(env.NEXT_PUBLIC_SITE_URL),
    NEXT_PUBLIC_SITE_ENV: clean(env.NEXT_PUBLIC_SITE_ENV),
  });
  return {
    origin: parsed.NEXT_PUBLIC_SITE_URL,
    indexable: parsed.NEXT_PUBLIC_SITE_ENV === 'production',
  };
}

/** Site settings of this build. Next inlines `NEXT_PUBLIC_*` literally, so name them in full. */
export function siteEnv(): SiteEnv {
  return readSiteEnv({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SITE_ENV: process.env.NEXT_PUBLIC_SITE_ENV,
  });
}
