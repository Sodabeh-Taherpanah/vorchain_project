import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { localeFrom, pageMetadata } from '@/lib/seo.ts';

import { LegalDocument } from '@/components/legal/legal-document.tsx';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await localeFrom(params);
  const t = await getTranslations({ locale, namespace: 'legalNotice' });
  return pageMetadata(locale, '/impressum', { title: t('title') });
}

// Public slugs: /de/impressum and /en/legal-notice.
export default function ImpressumPage() {
  return <LegalDocument namespace="legalNotice" />;
}
