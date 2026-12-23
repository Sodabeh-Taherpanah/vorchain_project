import { useLocale, useTranslations } from 'next-intl';

import { FAQ_QUESTIONS } from '@/components/sections/faq-section.tsx';
import { absoluteUrl } from '@/lib/seo.ts';
import { siteEnv } from '@/lib/site-url.ts';
import { GITHUB_URL } from '@/lib/site.ts';
import { landingStructuredData } from '@/lib/structured-data.ts';

import { JsonLd } from './json-ld.tsx';

/** Structured data of `/`, built from the same catalog keys the visible FAQ and metadata use. */
export function LandingStructuredData() {
  const locale = useLocale();
  const site = useTranslations('metadata');
  const faq = useTranslations('home.faq');
  const { origin } = siteEnv();

  return (
    <JsonLd
      data={landingStructuredData({
        origin,
        pageUrl: absoluteUrl('/', locale, origin),
        locale,
        name: site('siteName'),
        description: site('description'),
        sameAs: [GITHUB_URL],
        faq: FAQ_QUESTIONS.map((question) => ({
          question: faq(`items.${question}.question`),
          answer: faq(`items.${question}.answer`),
        })),
      })}
    />
  );
}
