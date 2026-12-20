/**
 * Colours of the Open Graph images. `next/og` (satori) renders outside the page, so it cannot read
 * the CSS variables of the theme; these literals approximate the light theme tokens in
 * `packages/ui/src/styles/theme.css` (background, foreground, muted foreground, signal-strong).
 * Kept in a `.ts` file on purpose: components must use tokens (`no-raw-colours.test.ts`).
 */
export const OG_COLOURS = {
  background: '#f7f8fa',
  foreground: '#14181f',
  muted: '#4b5563',
  signal: '#b45309',
} as const;
