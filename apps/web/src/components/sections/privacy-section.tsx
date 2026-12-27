import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Callout } from '@vorchain/ui/components/callout';
import { PRIVACY_TEST_URL } from '@/lib/site.ts';

import { Section } from './section.tsx';

/** The privacy promise, with a link to the automated test that enforces it. */
export function PrivacySection() {
  const t = useTranslations('home.privacy');

  return (
    <Section id="privacy" title={t('title')}>
      <Callout tone="ok" icon={<ShieldCheck />} className="mt-8 max-w-3xl p-6">
        <div className="space-y-3">
          <p className="text-lead text-foreground">{t('text')}</p>
          <p>{t('proof')}</p>
          <a
            href={PRIVACY_TEST_URL}
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1 rounded-md font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
          >
            {t('proofLink')}
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only">{t('external')}</span>
          </a>
        </div>
      </Callout>
    </Section>
  );
}
