import { useLocale, useTranslations } from 'next-intl';

import { Badge } from '@vorchain/ui/components/badge';
import { Stat, StatGroup } from '@vorchain/ui/components/stat';

import { formatIsoDate } from '@/components/demo/analysis-settings-model.ts';
import type { LandingPreview } from '@/lib/landing-preview.ts';

const TILES = [
  { key: 'critical', tone: 'critical' },
  { key: 'warning', tone: 'default' },
  { key: 'hidden', tone: 'signal' },
] as const;

/**
 * Static picture of a demo result: summary tiles and the top of the ranked list. It is hidden from
 * assistive technology (nothing in it can be used); the caption says in words what it shows.
 */
export function ProductPreview({ preview }: { readonly preview: LandingPreview }) {
  const t = useTranslations('home.preview');
  const report = useTranslations('demo.report');
  const locale = useLocale();

  return (
    <figure data-testid="product-preview" className="min-w-0">
      <div
        aria-hidden="true"
        className="space-y-3 rounded-xl border bg-card p-3 text-card-foreground shadow-lg motion-safe:animate-in motion-safe:duration-300 motion-safe:slide-in-from-bottom-2 sm:p-4"
      >
        <StatGroup className="grid-cols-3 gap-2 sm:grid-cols-3 lg:grid-cols-3">
          {TILES.map((tile) => (
            <Stat
              key={tile.key}
              className="justify-between p-3"
              tone={tile.tone}
              label={report(`tiles.${tile.key}`)}
              value={preview.summary[tile.key]}
            />
          ))}
        </StatGroup>
        <table className="w-full text-left text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-medium">{report('table.severity')}</th>
              <th className="py-1 pr-2 font-medium">{report('table.material')}</th>
              <th className="py-1 font-medium">{report('table.criticalDate')}</th>
            </tr>
          </thead>
          <tbody>
            {preview.rows.map((row) => (
              <tr key={row.materialId} className="border-t align-top">
                <td className="py-2 pr-2">
                  <Badge variant={row.severity === 'CRITICAL' ? 'critical' : 'warning'}>
                    {report(`severity.${row.severity}`)}
                  </Badge>
                </td>
                <td className="py-2 pr-2">
                  <span className="block font-mono">{row.materialId}</span>
                  {row.hidden && (
                    <Badge variant="signal" className="mt-1">
                      {report('table.hiddenBadge')}
                    </Badge>
                  )}
                </td>
                <td className="py-2 font-mono tabular-nums">
                  {formatIsoDate(row.criticalDate, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        {t('caption', {
          critical: preview.summary.critical,
          warning: preview.summary.warning,
          hidden: preview.summary.hidden,
        })}
      </figcaption>
    </figure>
  );
}
