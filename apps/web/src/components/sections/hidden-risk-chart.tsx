import type { ProjectionSeries } from '@vorchain/engine';
import { useLocale, useTranslations } from 'next-intl';

import { formatShortDate, projectionOutlook } from '../demo/projection-model.ts';
import {
  makeScale,
  seriesToPath,
  shortfallPath,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './chart-geometry.ts';

const TICK_FONT = 16;
const X_TICK_COUNT = 4;

/**
 * The landing page's signature figure (ADR-0011): one material, ERP view (dashed) against the
 * realistic view (solid), stock-out shaded. A Server Component that draws plain SVG from a series
 * the real engine computed at build time, so it ships no client JS and no chart library. The
 * `figcaption` is the text alternative; the SVG itself is `aria-hidden`.
 */
export function HiddenRiskChart({ series }: { series: ProjectionSeries }) {
  const t = useTranslations('home.problem.chart');
  const locale = useLocale();
  const { erp, realistic } = projectionOutlook(series);
  const days = series.points.length;

  const erpStock = series.points.map((p) => p.erpStock);
  const realisticStock = series.points.map((p) => p.realisticStock);
  const scale = makeScale(series.points.length, [...erpStock, ...realisticStock]);
  const dayStep = Math.max(1, Math.floor(series.points.length / X_TICK_COUNT));
  const xTicks = series.points.flatMap((p, i) => (i % dayStep === 0 ? [{ i, date: p.date }] : []));

  const caption =
    realistic.kind !== 'stockOut'
      ? t('captionCalm', { material: series.materialId, days })
      : erp.kind === 'none'
        ? t('captionHidden', {
            material: series.materialId,
            days,
            date: formatShortDate(realistic.date, locale),
          })
        : t('captionLater', {
            material: series.materialId,
            days,
            date: formatShortDate(realistic.date, locale),
            erpDate: formatShortDate(erp.date, locale),
          });

  return (
    <figure className="w-full rounded-xl border bg-card p-4" data-testid="hidden-risk-chart">
      <svg
        viewBox={['0', '0', VIEW_WIDTH, VIEW_HEIGHT].join(' ')}
        aria-hidden="true"
        className="block aspect-[16/10] w-full"
      >
        {scale.yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={scale.left}
              x2={scale.right}
              y1={scale.y(tick)}
              y2={scale.y(tick)}
              stroke="var(--border)"
              strokeWidth={tick === 0 ? 0 : 1}
            />
            <text
              x={scale.left - 8}
              y={scale.y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={TICK_FONT}
              fill="var(--muted-foreground)"
            >
              {tick}
            </text>
          </g>
        ))}
        {xTicks.map(({ i, date }) => (
          <text
            key={date}
            x={scale.x(i)}
            y={scale.bottom + 26}
            textAnchor="start"
            fontSize={TICK_FONT}
            fill="var(--muted-foreground)"
          >
            {formatShortDate(date, locale)}
          </text>
        ))}
        <g className="hidden-risk-draw">
          <path d={shortfallPath(realisticStock, scale)} fill="var(--chart-3)" fillOpacity={0.2} />
          <line
            x1={scale.left}
            x2={scale.right}
            y1={scale.y(0)}
            y2={scale.y(0)}
            stroke="var(--chart-3)"
            strokeWidth={1.5}
          />
          <path
            d={seriesToPath(erpStock, scale)}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth={3}
            strokeDasharray="10 6"
          />
          <path
            d={seriesToPath(realisticStock, scale)}
            fill="none"
            stroke="var(--chart-2)"
            strokeWidth={4}
          />
        </g>
      </svg>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <li className="flex items-center gap-2">
          <svg aria-hidden="true" width="24" height="10">
            <line
              x1="0"
              x2="24"
              y1="5"
              y2="5"
              stroke="var(--chart-1)"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
          </svg>
          {t('erp')}
        </li>
        <li className="flex items-center gap-2">
          <svg aria-hidden="true" width="24" height="10">
            <line x1="0" x2="24" y1="5" y2="5" stroke="var(--chart-2)" strokeWidth="4" />
          </svg>
          {t('realistic')}
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-6 shrink-0 bg-critical/20 ring-1 ring-critical"
          />
          {t('stockOut')}
        </li>
      </ul>
      <figcaption className="mt-3 text-sm">
        {caption} <span className="text-muted-foreground">{t('source')}</span>
      </figcaption>
    </figure>
  );
}
