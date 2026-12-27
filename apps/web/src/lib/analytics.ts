/**
 * The only funnel events (spec §1). An event is its name and nothing else: the signature takes no
 * properties, so file names, counts or results cannot be attached by mistake (ADR-0003, ADR-0012).
 */
export type AnalyticsEvent = 'demo_started' | 'demo_completed' | 'contact_submitted';

declare global {
  interface Window {
    /** Defined by `AnalyticsScript` only on the production site with a script id. */
    plausible?: (event: string) => void;
  }
}

/** Counts one event. A no-op unless the analytics script was added to the page. */
export function track(event: AnalyticsEvent): void {
  if (typeof window === 'undefined') return;
  window.plausible?.(event);
}
