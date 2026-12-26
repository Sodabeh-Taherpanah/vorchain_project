import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import { LegalDocument } from './legal-document.tsx';

const catalogs = { de, en } as const;

describe.each([
  ['de', 'legalNotice'],
  ['de', 'privacy'],
  ['en', 'legalNotice'],
  ['en', 'privacy'],
] as const)('LegalDocument %s/%s', (locale, namespace) => {
  const renderDoc = () =>
    render(
      <NextIntlClientProvider locale={locale} messages={catalogs[locale]}>
        <LegalDocument namespace={namespace} />
      </NextIntlClientProvider>,
    );

  it('renders one h1 and a table of contents whose links all point at a section heading', () => {
    renderDoc();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const links = within(screen.getByRole('navigation')).getAllByRole('link');
    expect(links.length).toBeGreaterThan(3);
    for (const link of links) {
      const id = link.getAttribute('href')?.slice(1) ?? '';
      expect(document.getElementById(id)?.tagName).toBe('H2');
    }
  });

  it('shows owner placeholders as visible marks and a draft notice', () => {
    renderDoc();
    expect(screen.getByRole('note')).toBeDefined();
    const marks = document.querySelectorAll('mark');
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) expect(mark.textContent).toMatch(/^TODO\(owner: /u);
  });
});

describe('privacy policy content', () => {
  it('has the same sections in both locales, covering the topics the backlog requires', () => {
    expect(de.privacy.sections).toHaveLength(en.privacy.sections.length);
    const text = (locale: 'de' | 'en') =>
      catalogs[locale].privacy.sections.flatMap((s) => s.paragraphs).join(' ');
    for (const locale of ['de', 'en'] as const) {
      for (const term of ['Hetzner', 'Brevo', 'Plausible']) expect(text(locale)).toContain(term);
    }
    expect(en.legalNotice.sections).toHaveLength(de.legalNotice.sections.length);
  });
});
