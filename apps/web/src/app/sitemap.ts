import type { MetadataRoute } from 'next';

import { routing } from '@/i18n/routing.ts';
import { absoluteUrl, languageAlternates, type Route } from '@/lib/seo.ts';

export const dynamic = 'force-static';

const ROUTES = Object.keys(routing.pathnames) as Route[];

/**
 * Every localized page once per locale, each with its `hreflang` alternates. No `lastModified`:
 * a date that changes on every build tells crawlers nothing true.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.flatMap((route) =>
    routing.locales.map((locale) => ({
      url: absoluteUrl(route, locale),
      alternates: { languages: languageAlternates(route) },
    })),
  );
}
