import { ImageResponse } from 'next/og';

import { OG_COLOURS } from './og-palette.ts';

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = 'image/png';

interface OgCopy {
  readonly brand: string;
  readonly title: string;
  readonly subtitle: string;
}

/**
 * The 1200x630 link-preview card: brand, headline and one supporting line. Text comes from the
 * message catalog in the page's locale; the default font keeps the build free of font downloads.
 */
export function renderOgImage({ brand, title, subtitle }: OgCopy): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: OG_COLOURS.background,
        color: OG_COLOURS.foreground,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 40, fontWeight: 700 }}>
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            background: OG_COLOURS.signal,
            marginRight: 16,
          }}
        />
        {brand}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
        <div style={{ fontSize: 34, marginTop: 28, color: OG_COLOURS.muted, lineHeight: 1.3 }}>
          {subtitle}
        </div>
      </div>
    </div>,
    OG_SIZE,
  );
}
