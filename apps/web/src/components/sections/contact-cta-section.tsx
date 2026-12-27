import { useTranslations } from 'next-intl';

import { buttonVariants } from '@vorchain/ui/components/button';
import { CtaBand } from '@vorchain/ui/components/cta-band';
import { Link } from '@/i18n/navigation.ts';

/** Closing call to action: leads to the contact page (`/de/kontakt`, `/en/contact`). */
export function ContactCtaSection() {
  const t = useTranslations('home.cta');

  return (
    <CtaBand
      id="contact"
      title={t('title')}
      description={t('text')}
      actions={
        <Link
          href="/kontakt"
          className={buttonVariants({ variant: 'secondary', size: 'lg', className: 'h-11 px-4' })}
        >
          {t('button')}
        </Link>
      }
    />
  );
}
