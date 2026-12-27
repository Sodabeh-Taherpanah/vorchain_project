import Script from 'next/script';

import { readAnalyticsConfig } from '@/lib/analytics-config.ts';

/** Plausible's documented queue stub: events fired before the script loads are replayed. */
const INIT = (eventPath: string) =>
  'window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},' +
  'plausible.init=plausible.init||function(i){plausible.o=i||{}};' +
  `plausible.init({endpoint:${JSON.stringify(eventPath)}})`;

/**
 * Cookieless analytics (ADR-0012): loads Plausible through our own origin, after the page is
 * interactive. Renders nothing unless this is the production build with a script id, so previews
 * and local runs send nothing.
 */
export function AnalyticsScript() {
  // `NEXT_PUBLIC_*` is inlined only when named in full, so each variable is spelled out.
  const config = readAnalyticsConfig({
    NEXT_PUBLIC_ANALYTICS_SCRIPT_ID: process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_ID,
    NEXT_PUBLIC_SITE_ENV: process.env.NEXT_PUBLIC_SITE_ENV,
  });
  if (config === null) return null;
  return (
    <>
      <Script id="analytics-init" strategy="afterInteractive">
        {INIT(config.eventPath)}
      </Script>
      <Script src={config.scriptPath} strategy="afterInteractive" />
    </>
  );
}
