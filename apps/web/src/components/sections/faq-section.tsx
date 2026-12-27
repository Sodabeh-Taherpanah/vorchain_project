import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Section } from '@vorchain/ui/components/section';
import { SectionHeader } from '@vorchain/ui/components/section-header';

/** Shared with the FAQPage structured data, so the markup and the visible list cannot drift. */
export const FAQ_QUESTIONS = ['data', 'integration', 'delay', 'upload', 'cost'] as const;

/**
 * FAQ as native `<details>` disclosures: keyboard-operable (Enter/Space on the summary) and
 * announced as expandable by screen readers without any client JavaScript.
 */
export function FaqSection() {
  const t = useTranslations('home.faq');

  return (
    <Section id="faq" aria-labelledby="faq-heading" tone="muted">
      <div className="grid gap-8 lg:grid-cols-3">
        <SectionHeader titleId="faq-heading" title={t('title')} />
        <div className="min-w-0 divide-y self-start rounded-xl border bg-card text-card-foreground lg:col-span-2">
          {FAQ_QUESTIONS.map((question) => (
            <details key={question} className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {t(`items.${question}.question`)}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="px-5 pb-4 text-muted-foreground">{t(`items.${question}.answer`)}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
