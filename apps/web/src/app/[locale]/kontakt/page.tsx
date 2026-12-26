import type { Metadata } from 'next';
import { NextIntlClientProvider, useLocale, useMessages, useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { Container } from '@vorchain/ui/components/container';

import { ContactForm } from '@/components/contact/contact-form.tsx';
import { localeFrom, pageMetadata } from '@/lib/seo.ts';

import { sendContact } from './actions.ts';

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

// Public slugs: /de/kontakt and /en/contact. Static page; the form posts to a Server Action.
export default function KontaktPage() {
  const t = useTranslations('contact');
  // Only the form's own namespace goes to the browser, not the whole catalog.
  const locale = useLocale();
  const { contact } = useMessages();
  return (
    <Container size="narrow" className="py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-4 max-w-prose text-muted-foreground">{t('intro')}</p>
      <NextIntlClientProvider locale={locale} messages={{ contact }}>
        <ContactForm action={sendContact} />
      </NextIntlClientProvider>
    </Container>
  );
}
