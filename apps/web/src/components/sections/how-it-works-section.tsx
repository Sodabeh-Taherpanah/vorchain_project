import { Calculator, FileSpreadsheet, ListChecks } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { FeatureCard } from '@vorchain/ui/components/feature-card';

import { Section } from './section.tsx';

/** Anchor of this section; the hero's secondary link jumps here. */
export const HOW_IT_WORKS_ID = 'how-it-works';

const STEPS = [
  { key: 'export', Icon: FileSpreadsheet },
  { key: 'analyse', Icon: Calculator },
  { key: 'act', Icon: ListChecks },
] as const;

/** "So funktioniert's": the three steps from ERP export to a ranked list of actions. */
export function HowItWorksSection() {
  const t = useTranslations('home.howItWorks');

  return (
    <Section id={HOW_IT_WORKS_ID} title={t('title')} className="bg-muted">
      <ol className="mt-8 grid gap-6 md:grid-cols-3">
        {STEPS.map(({ key, Icon }) => (
          // The pseudo element is the connector to the next step, at the height of the icons.
          <li
            key={key}
            className="relative md:not-last:after:absolute md:not-last:after:top-11 md:not-last:after:left-full md:not-last:after:h-px md:not-last:after:w-6 md:not-last:after:bg-foreground/40"
          >
            <FeatureCard
              title={t(`steps.${key}.title`)}
              icon={<Icon />}
              className="motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
            >
              {t(`steps.${key}.text`)}
            </FeatureCard>
          </li>
        ))}
      </ol>
    </Section>
  );
}
