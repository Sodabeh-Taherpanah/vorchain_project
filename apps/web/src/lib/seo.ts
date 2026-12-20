import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { getPathname } from '@/i18n/navigation.ts';
import { routing } from '@/i18n/routing.ts';

import { siteEnv } from './site-url.ts';

/** Internal route names (folder names under `src/app/[locale]`). */
export type Route = keyof typeof routing.pathnames;

/** Absolute URL of `route` in `locale`, e.g. `https://vorchain.de/en/contact`. */
export function absoluteUrl(route: Route, locale: Locale, origin = siteEnv().origin): string {
  return origin + getPathname({ locale, href: route });
}

/** The route's locale as a typed `Locale`; anything else is a 404 (same rule as the layout). */
export async function localeFrom(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}

/** `hreflang` map for one route: every locale plus `x-default` pointing at the default locale. */
export function languageAlternates(route: Route, origin?: string): Record<string, string> {
  return {
    ...Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(route, l, origin)])),
    'x-default': absoluteUrl(route, routing.defaultLocale, origin),
  };
}

const OPEN_GRAPH_LOCALE: Record<string, string> = { de: 'de_DE', en: 'en_GB' };

interface PageCopy {
  /** Page title; the layout's title template appends the site name. Omit on the landing page. */
  readonly title?: string;
  /** Page description; omit to inherit the site description. */
  readonly description?: string;
}

/**
 * Per-page, per-locale metadata: canonical URL, `hreflang` alternates and Open Graph. The page
 * title and description come from the message catalog, never from literals (AGENTS.md §2).
 */
export async function pageMetadata(
  locale: Locale,
  route: Route,
  copy: PageCopy = {},
): Promise<Metadata> {
  const site = await getTranslations({ locale, namespace: 'metadata' });
  const title = copy.title ?? site('title');
  const description = copy.description ?? site('description');
  const url = absoluteUrl(route, locale);

  return {
    ...(copy.title === undefined ? {} : { title: copy.title }),
    ...(copy.description === undefined ? {} : { description: copy.description }),
    alternates: { canonical: url, languages: languageAlternates(route) },
    openGraph: {
      type: 'website',
      siteName: site('siteName'),
      title,
      description,
      url,
      locale: OPEN_GRAPH_LOCALE[locale] ?? locale,
      alternateLocale: routing.locales
        .filter((l) => l !== locale)
        .map((l) => OPEN_GRAPH_LOCALE[l] ?? l),
    },
  };
}
