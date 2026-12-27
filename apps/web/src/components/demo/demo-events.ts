import { track } from '../../lib/analytics.ts';

/**
 * Funnel events of the demo. By design an event carries its name and nothing else: never file
 * names, counts or any other demo data (AGENTS.md §3, Analytics; ADR-0003).
 */
export type DemoEvent = 'demo_started' | 'demo_completed';

// Each demo event counts once per page session, so loading a second file or changing a setting
// does not inflate the funnel. Memory only: no cookie, no storage (Phase 1 sets none).
const sent = new Set<DemoEvent>();

export function trackDemoEvent(event: DemoEvent): void {
  if (sent.has(event)) return;
  sent.add(event);
  track(event);
}
