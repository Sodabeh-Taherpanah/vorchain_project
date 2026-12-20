import { describe, expect, it } from 'vitest';

import { projectionOutlook } from '@/components/demo/projection-model.ts';

import { HIDDEN_RISK_MATERIAL, loadHiddenRiskSeries } from './hidden-risk-series.ts';

describe('loadHiddenRiskSeries', () => {
  it('projects the sample material over 28 days from the sample date', async () => {
    const { series, asOf } = await loadHiddenRiskSeries();
    expect(series.materialId).toBe(HIDDEN_RISK_MATERIAL);
    expect(series.points).toHaveLength(28);
    expect(series.points[0]?.date).toBe(asOf);
  });

  it('is a hidden risk: the realistic view runs out before the ERP view shows any problem', async () => {
    const { series } = await loadHiddenRiskSeries();
    const { realistic, erp } = projectionOutlook(series);
    if (realistic.kind !== 'stockOut') throw new Error('expected a realistic stock-out');
    expect(erp.kind === 'none' || erp.date > realistic.date).toBe(true);
  });
});
