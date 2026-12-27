import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import type { LandingPreview } from '@/lib/landing-preview.ts';

import { ErpComparison } from './erp-comparison.tsx';
import { Section } from './section.tsx';

const POINTS = ['promised', 'late', 'hidden'] as const;

/**
 * "Das Problem": why the ERP view is too optimistic. `chart` is the hidden-risk figure (P1-22); the
 * page loads its data, so this section stays a plain synchronous Server Component.
 */
export function ProblemSection({
  chart,
  comparison,
}: {
  chart: ReactNode;
  comparison: LandingPreview['comparison'];
}) {
  const t = useTranslations('home.problem');

  return (
    <Section id="problem" title={t('title')}>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="max-w-prose text-lg">{t('lead')}</p>
          <ul className="mt-6 space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex gap-3 text-muted-foreground">
                <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-signal" />
                {t(`points.${point}`)}
              </li>
            ))}
          </ul>
          <ErpComparison comparison={comparison} />
        </div>
        {chart}
      </div>
    </Section>
  );
}
