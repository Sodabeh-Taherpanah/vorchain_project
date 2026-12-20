/**
 * Pure SVG geometry for the landing page's hidden-risk chart. No React, so every rule is
 * unit-tested. Stock is end-of-day, so lines are steps (same shape as the demo drawer chart).
 */

export const VIEW_WIDTH = 640;
export const VIEW_HEIGHT = 400;
const MARGIN = { top: 16, right: 16, bottom: 40, left: 56 } as const;

export interface ChartScale {
  /** Left edge of day `index`; day `count` is the right edge of the plot. */
  readonly x: (index: number) => number;
  readonly y: (value: number) => number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly yTicks: readonly number[];
}

// `+ 0` turns -0 into 0 so tick values compare and print cleanly.
const round = (n: number): number => Math.round(n * 100) / 100 + 0;

/** Up to ~5 "nice" tick values (1, 2, 5 x 10^k) covering `[min, max]`. */
export function niceTicks(min: number, max: number): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const raw = span / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10] as const).map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step / 1e6; v += step) {
    ticks.push(round(v));
  }
  return ticks;
}

/**
 * Scale for `count` days and the given stock values. The y range always includes 0 (the stock-out
 * line) and gets 8 % headroom so a line never touches the frame.
 */
export function makeScale(count: number, values: readonly number[]): ChartScale {
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const pad = (hi - lo || 1) * 0.08;
  const min = lo < 0 ? lo - pad : 0;
  const max = hi + pad;
  const left = MARGIN.left;
  const right = VIEW_WIDTH - MARGIN.right;
  const top = MARGIN.top;
  const bottom = VIEW_HEIGHT - MARGIN.bottom;
  return {
    x: (index) => round(left + (index * (right - left)) / Math.max(1, count)),
    y: (value) => round(bottom - ((value - min) / (max - min)) * (bottom - top)),
    left,
    right,
    top,
    bottom,
    yTicks: niceTicks(min, max),
  };
}

/** Step-after line through one value per day: hold the value until the next day starts. */
export function seriesToPath(values: readonly number[], scale: ChartScale): string {
  const first = values[0];
  if (first === undefined) return '';
  let d = `M${String(scale.x(0))} ${String(scale.y(first))}`;
  values.slice(1).forEach((value, i) => {
    d += `H${String(scale.x(i + 1))}V${String(scale.y(value))}`;
  });
  return `${d}H${String(scale.right)}`;
}

/** The shaded stock-out: one rectangle per day whose stock is below 0, between 0 and the line. */
export function shortfallPath(values: readonly number[], scale: ChartScale): string {
  const zero = scale.y(0);
  return values
    .map((value, i) =>
      value < 0
        ? `M${String(scale.x(i))} ${String(zero)}H${String(scale.x(i + 1))}V${String(scale.y(value))}H${String(scale.x(i))}Z`
        : '',
    )
    .join('');
}
