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
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return pageMetadata(locale, '/datenschutz', { title: t('title') });
}

// Public slugs: /de/datenschutz and /en/privacy. The privacy policy arrives in P1-24.
export default function DatenschutzPage() {
  const t = useTranslations('privacy');
  return <PageStub title={t('title')} />;
}
