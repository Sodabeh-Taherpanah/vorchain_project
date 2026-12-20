import { render, screen } from '@testing-library/react';
import { materialId, type IsoDate, type ProjectionSeries } from '@vorchain/engine';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import { HiddenRiskChart } from './hidden-risk-chart.tsx';

const day = (n: number) => `2026-10-${String(n).padStart(2, '0')}` as IsoDate;

/** Stock per day for both views; receipts and demand do not matter to the drawing. */
function series(erp: number[], realistic: number[]): ProjectionSeries {
  return {
    materialId: materialId('MX'),
    safetyStock: 0,
    points: erp.map((erpStock, i) => ({
      date: day(i + 1),
      demand: 0,
      erpReceipts: 0,
      realisticReceipts: 0,
      erpStock,
      realisticStock: realistic[i] ?? 0,
    })),
  };
}

function renderChart(s: ProjectionSeries, locale: 'de' | 'en' = 'en') {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'de' ? de : en}>
      <HiddenRiskChart series={s} />
    </NextIntlClientProvider>,
  );
  return screen.getByTestId('hidden-risk-chart').querySelector('figcaption')?.textContent ?? '';
}

describe('HiddenRiskChart caption', () => {
  it('names the stock-out date when the ERP view shows no problem (hidden risk)', () => {
    const caption = renderChart(series([5, 5, 5, 5], [5, 5, -1, -2]));
    expect(caption).toContain('no shortage');
    expect(caption).toContain('runs out on 10-03');
  });

  it('names both dates when the ERP view sees the shortage later', () => {
    const caption = renderChart(series([5, 5, 5, -1], [5, -1, -2, -3]));
    expect(caption).toContain('only from 10-04');
    expect(caption).toContain('on 10-02');
  });

  it('formats dates the German way in the German locale', () => {
    expect(renderChart(series([5, 5, 5, 5], [5, 5, -1, -2]), 'de')).toContain('03.10.');
  });

  it('says stock lasts when the realistic view never runs out', () => {
    expect(renderChart(series([5, 5], [5, 4]))).toContain('stock lasts');
  });
});
