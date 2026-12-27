import { CircleCheck, Clock, TriangleAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Card } from '@vorchain/ui/components/card';

import { formatIsoDate } from '@/components/demo/analysis-settings-model.ts';
import type { LandingPreview } from '@/lib/landing-preview.ts';

/** The same material twice: what the ERP reports and what really happens. */
export function ErpComparison({
  comparison,
}: {
  readonly comparison: LandingPreview['comparison'];
}) {
  const t = useTranslations('home.problem.compare');
  const locale = useLocale();
  const { materialId, erpViewDate, criticalDate } = comparison;

  return (
    <dl className="mt-8 grid gap-4 sm:grid-cols-2">
      <Card className="gap-2 p-4">
        <dt className="text-sm text-muted-foreground">{t('erp', { material: materialId })}</dt>
        <dd className="flex items-center gap-2 font-semibold">
          {erpViewDate === null ? (
            <>
              <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-ok" />
              {t('ok')}
            </>
          ) : (
            // Not "fine": the ERP does see it, but too late.
            <>
              <Clock aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              {t('later', { date: formatIsoDate(erpViewDate, locale) })}
            </>
          )}
        </dd>
      </Card>
      <Card className="gap-2 border-signal p-4">
        <dt className="text-sm text-muted-foreground">{t('real', { material: materialId })}</dt>
        <dd className="flex items-center gap-2 font-semibold">
          <TriangleAlert aria-hidden="true" className="size-5 shrink-0 text-signal-strong" />
          {t('shortage', { date: formatIsoDate(criticalDate, locale) })}
        </dd>
      </Card>
    </dl>
  );
}
