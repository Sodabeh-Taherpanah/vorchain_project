import { getTranslations } from 'next-intl/server';

import { routing } from '@/i18n/routing.ts';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/og-image.tsx';
import { localeFrom } from '@/lib/seo.ts';

export const alt = 'Vorchain';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** One image per locale, generated at build time instead of on request. */
export function generateStaticParams(): { locale: string }[] {
  return routing.locales.map((locale) => ({ locale }));
}

/** Link preview of `/`, one per locale, rendered once at build time. */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await localeFrom(params);
  const [site, home] = await Promise.all([
    getTranslations({ locale, namespace: 'metadata' }),
    getTranslations({ locale, namespace: 'home' }),
  ]);
  return renderOgImage({
    brand: site('siteName'),
    title: home('title'),
    subtitle: home('tagline'),
  });
}
