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
  const t = await getTranslations({ locale, namespace: 'contact' });
  return pageMetadata(locale, '/kontakt', {
    title: t('title'),
    description: (await getTranslations({ locale, namespace: 'metadata.pages.contact' }))(
      'description',
    ),
  });
}

// Public slugs: /de/kontakt and /en/contact. The contact form arrives in P1-25.
export default function KontaktPage() {
  const t = useTranslations('contact');
  return <PageStub title={t('title')} />;
}
