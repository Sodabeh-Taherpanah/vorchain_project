import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import { PRIVACY_TEST_URL } from '../../lib/site.ts';
import HomePage from './page.tsx';

const catalogs = { de, en } as const;

async function renderHome(locale: 'de' | 'en') {
  const page = await HomePage();
  const { container } = render(
    <NextIntlClientProvider locale={locale} messages={catalogs[locale]}>
      {page}
    </NextIntlClientProvider>,
  );
  return { m: catalogs[locale].home, container };
}

describe.each([
  ['de', '/de/demo', '/de/kontakt'],
  ['en', '/en/demo', '/en/contact'],
] as const)('landing page (%s)', (locale, demoHref, contactHref) => {
  it('keeps a logical heading outline: one h1, then one h2 per section', async () => {
    const { m } = await renderHome(locale);

    const outline = screen
      .getAllByRole('heading')
      .map((heading) => `${heading.tagName}:${heading.textContent}`);

    expect(outline).toEqual([
      `H1:${m.title}`,
      `H2:${m.problem.title}`,
      `H2:${m.howItWorks.title}`,
      `H3:${m.howItWorks.steps.export.title}`,
      `H3:${m.howItWorks.steps.analyse.title}`,
      `H3:${m.howItWorks.steps.act.title}`,
      `H2:${m.privacy.title}`,
      `H2:${m.faq.title}`,
      `H2:${m.cta.title}`,
    ]);
  });

  it('exposes every content section as a labelled region', async () => {
    const { m } = await renderHome(locale);

    for (const name of [
      m.title,
      m.problem.title,
      m.howItWorks.title,
      m.privacy.title,
      m.faq.title,
      m.cta.title,
    ]) {
      expect(screen.getByRole('region', { name })).toBeDefined();
    }
  });

  it('leads from the hero to the demo with a localized link', async () => {
    const { m } = await renderHome(locale);

    const hero = within(screen.getByRole('region', { name: m.title }));
    expect(hero.getByRole('link', { name: m.hero.cta }).getAttribute('href')).toBe(demoHref);
    expect(hero.getByRole('link', { name: m.hero.secondary }).getAttribute('href')).toBe(
      '#how-it-works',
    );
  });

  it('ends with a call to action that links the localized contact page', async () => {
    const { m } = await renderHome(locale);

    const cta = within(screen.getByRole('region', { name: m.cta.title }));
    expect(cta.getByRole('link', { name: m.cta.button }).getAttribute('href')).toBe(contactHref);
  });

  it('states the privacy promise and links to the test that proves it', async () => {
    const { m } = await renderHome(locale);

    const privacy = within(screen.getByRole('region', { name: m.privacy.title }));
    const proof = privacy.getByRole('link', { name: new RegExp(m.privacy.proofLink) });
    expect(proof.getAttribute('href')).toBe(PRIVACY_TEST_URL);
    expect(proof.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('renders the FAQ as native, closed disclosures (no client JS)', async () => {
    const { m } = await renderHome(locale);

    const faq = screen.getByRole('region', { name: m.faq.title });
    const items = faq.querySelectorAll('details');
    const questions = Object.values(m.faq.items).map((item) => item.question);

    expect(items).toHaveLength(questions.length);
    expect([...items].map((item) => item.querySelector('summary')?.textContent)).toEqual(questions);
    expect([...items].every((item) => !item.open)).toBe(true);
  });
});

describe.each(['de', 'en'] as const)('hidden-risk chart (%s)', (locale) => {
  it('draws the engine output as SVG with a text alternative and no client JS', async () => {
    const { container } = await renderHome(locale);

    const figure = within(container).getByTestId('hidden-risk-chart');
    const svg = figure.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 640 400');
    expect(svg?.getAttribute('class')).toMatch(/aspect-\[/);
    // ERP (dashed) and realistic lines, one shaded stock-out area.
    expect(svg?.querySelectorAll('path[stroke-dasharray]')).toHaveLength(1);
    expect(svg?.querySelector('path[fill-opacity]')?.getAttribute('d')).toMatch(/^M/);
    const caption = figure.querySelector('figcaption')?.textContent ?? '';
    expect(caption).toContain('M0030');
    expect(caption).toContain(catalogs[locale].home.problem.chart.source);
    expect(figure.querySelector('script, [data-nimg]')).toBeNull();
  });
});

describe.each(['de', 'en'] as const)('structured data (%s)', (locale) => {
  it('embeds Organization, SoftwareApplication and a FAQPage with the visible questions', async () => {
    const { container } = await renderHome(locale);

    const script = container.querySelector('script[type="application/ld+json"]');
    const graph = (JSON.parse(script?.textContent ?? '{}') as { '@graph': { '@type': string }[] })[
      '@graph'
    ];
    expect(graph.map((node) => node['@type'])).toEqual([
      'Organization',
      'SoftwareApplication',
      'FAQPage',
    ]);

    const faq = graph[2] as unknown as { mainEntity: { name: string }[] };
    const visible = [...container.querySelectorAll('details summary')].map((s) => s.textContent);
    expect(faq.mainEntity.map((q) => q.name)).toEqual(visible);
  });
});

describe.each(['de', 'en'] as const)('product preview (%s)', (locale) => {
  it('shows engine results with a hidden risk, hidden from assistive technology', async () => {
    const { m, container } = await renderHome(locale);

    const figure = within(container).getByTestId('product-preview');
    const mockup = figure.querySelector('[aria-hidden="true"]');
    expect(mockup?.textContent).toContain(catalogs[locale].demo.report.table.hiddenBadge);
    expect(mockup?.querySelector('a, button, input, h1, h2, h3')).toBeNull();
    expect(mockup?.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(figure.querySelector('figcaption')?.textContent).toMatch(/\d/);
    expect(figure.querySelector('figcaption')?.textContent).not.toContain('{');
    expect(m.preview.caption).toContain('{hidden}');
  });

  it('contrasts the ERP view with the realistic shortage date', async () => {
    const { container } = await renderHome(locale);

    const terms = [...container.querySelectorAll('#problem dt')].map((dt) => dt.textContent);
    expect(terms).toHaveLength(2);
    expect(terms.every((term) => term.includes('M0030'))).toBe(true);
  });
});
