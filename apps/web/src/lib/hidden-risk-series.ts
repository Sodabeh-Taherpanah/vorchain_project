/**
 * The landing page's hidden-risk chart is computed by the real engine from the bundled sample
 * data (ADR-0011), not drawn by hand. Server-only: it runs while the page is generated, so the
 * visitor's browser receives plain SVG and no sample data or engine code.
 */
import {
  materialId,
  projectionSeries,
  type AnalysisInput,
  type IsoDate,
  type ProjectionSeries,
} from '@vorchain/engine';
import { chunkSourceFromBytes, loadSources } from '@vorchain/parsers';
import { sampleDatasets } from '@vorchain/sample-data';

import { DEFAULT_HORIZON_DAYS } from '@/components/demo/analysis-settings-model.ts';

/** A material of the German sample that the ERP view shows as fine and that really runs out. */
export const HIDDEN_RISK_MATERIAL = 'M0030';

export interface HiddenRiskSeries {
  readonly series: ProjectionSeries;
  readonly asOf: IsoDate;
}

/** The parsed German sample and its analysis date. Build-time only. */
export async function loadSampleInput(): Promise<{ input: AnalysisInput; asOf: IsoDate }> {
  const dataset = sampleDatasets.de;
  const encoder = new TextEncoder();
  const { input } = await loadSources(
    dataset.files.map((f) => chunkSourceFromBytes(f.name, encoder.encode(f.content))),
  );
  if (input === null) throw new Error('landing page: the bundled sample did not load');
  return { input, asOf: dataset.asOf };
}

/**
 * Projects `HIDDEN_RISK_MATERIAL` over the default 28-day window of the `de` sample.
 *
 * @throws Error if the bundled sample does not load or no longer contains the material
 * (a build-time programmer error: the build must fail rather than ship an empty chart).
 */
export async function loadHiddenRiskSeries(): Promise<HiddenRiskSeries> {
  const { input, asOf } = await loadSampleInput();
  const series = projectionSeries(input, materialId(HIDDEN_RISK_MATERIAL), {
    asOf,
    horizonDays: DEFAULT_HORIZON_DAYS,
  });
  return { series, asOf };
}
