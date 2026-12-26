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
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return pageMetadata(locale, '/datenschutz', { title: t('title') });
}

// Public slugs: /de/datenschutz and /en/privacy.
export default function DatenschutzPage() {
  return <LegalDocument namespace="privacy" />;
}
