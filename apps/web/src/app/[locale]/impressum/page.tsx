import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { localeFrom, pageMetadata } from '@/lib/seo.ts';
import { useTranslations } from 'next-intl';

import { PageStub } from '../../../components/page-stub.tsx';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await localeFrom(params);
  const t = await getTranslations({ locale, namespace: 'legalNotice' });
  return pageMetadata(locale, '/impressum', { title: t('title') });
}

// Public slugs: /de/impressum and /en/legal-notice. The legal text arrives in P1-24.
export default function ImpressumPage() {
  const t = useTranslations('legalNotice');
  return <PageStub title={t('title')} />;
}
