/**
 * The figures of the landing page's product mock-up and ERP comparison (P1-31), computed by the
 * real engine from the bundled German sample while the page is generated (ADR-0011).
 */
import { analyse, type IsoDate, type Report, type ShortageException } from '@vorchain/engine';

import { DEFAULT_HORIZON_DAYS } from '@/components/demo/analysis-settings-model.ts';

import { HIDDEN_RISK_MATERIAL, loadSampleInput } from './hidden-risk-series.ts';

/** Rows of the mock-up: the top of the ranked list, as the demo shows it. */
const PREVIEW_ROWS = 3;

export interface LandingPreview {
  readonly summary: Report['summary'];
  readonly rows: readonly ShortageException[];
  /** The chart's material: what the ERP shows (`null`: nothing) and what really happens. */
  readonly comparison: {
    readonly materialId: string;
    readonly erpViewDate: IsoDate | null;
    readonly criticalDate: IsoDate;
  };
}

/** @throws Error if the sample no longer contains the hidden risk (the build must then fail). */
export async function loadLandingPreview(): Promise<LandingPreview> {
  const { input, asOf } = await loadSampleInput();
  const report = analyse(input, { asOf, horizonDays: DEFAULT_HORIZON_DAYS });
  const example = report.exceptions.find((e) => e.materialId === HIDDEN_RISK_MATERIAL);
  if (example?.hidden !== true) {
    throw new Error('landing preview: the sample material is no longer a hidden risk');
  }
  return {
    summary: report.summary,
    rows: report.exceptions.slice(0, PREVIEW_ROWS),
    comparison: {
      materialId: example.materialId,
      erpViewDate: example.erpViewDate,
      criticalDate: example.criticalDate,
    },
  };
}
