import type { Metadata } from 'next';

import { localeFrom, pageMetadata } from '@/lib/seo.ts';
import { ContactCtaSection } from '@/components/sections/contact-cta-section.tsx';
import { FaqSection } from '@/components/sections/faq-section.tsx';
import { Hero } from '@/components/sections/hero.tsx';
import { HowItWorksSection } from '@/components/sections/how-it-works-section.tsx';
import { PrivacySection } from '@/components/sections/privacy-section.tsx';
import { HiddenRiskChart } from '@/components/sections/hidden-risk-chart.tsx';
import { loadHiddenRiskSeries } from '@/lib/hidden-risk-series.ts';
import { loadLandingPreview } from '@/lib/landing-preview.ts';
import { LandingStructuredData } from '@/components/seo/landing-structured-data.tsx';
import { ProblemSection } from '@/components/sections/problem-section.tsx';

/** The landing page keeps the site title and description from the layout. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await localeFrom(params);
  return pageMetadata(locale, '/');
}

/** Landing page (spec §3): static Server Components only, so `/` ships no page-specific JS.
 * The chart's data is computed by the engine while the page is generated (ADR-0011). */
export default async function HomePage() {
  const [{ series }, preview] = await Promise.all([loadHiddenRiskSeries(), loadLandingPreview()]);
  return (
    <>
      <LandingStructuredData />
      <Hero preview={preview} />
      <ProblemSection chart={<HiddenRiskChart series={series} />} comparison={preview.comparison} />
      <HowItWorksSection />
      <PrivacySection />
      <FaqSection />
      <ContactCtaSection />
    </>
  );
}
