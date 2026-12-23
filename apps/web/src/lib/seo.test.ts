import { createTranslator } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import de from '../../messages/de.json';
import en from '../../messages/en.json';
import { absoluteUrl, languageAlternates, localeFrom, pageMetadata } from './seo.ts';

const catalogs = { de, en } as const;

vi.mock('next-intl/server', () => ({
  getTranslations: ({ locale, namespace }: { locale: 'de' | 'en'; namespace: 'metadata' }) =>
    Promise.resolve(createTranslator({ locale, messages: catalogs[locale], namespace })),
}));

const ORIGIN = 'https://vorchain.example';

describe('absoluteUrl', () => {
  it.each([
    ['/', 'de', `${ORIGIN}/de`],
    ['/', 'en', `${ORIGIN}/en`],
    ['/demo', 'en', `${ORIGIN}/en/demo`],
    ['/kontakt', 'de', `${ORIGIN}/de/kontakt`],
    ['/kontakt', 'en', `${ORIGIN}/en/contact`],
    ['/impressum', 'en', `${ORIGIN}/en/legal-notice`],
    ['/datenschutz', 'en', `${ORIGIN}/en/privacy`],
  ] as const)('%s in %s is %s', (route, locale, expected) => {
    expect(absoluteUrl(route, locale, ORIGIN)).toBe(expected);
  });
});

describe('languageAlternates', () => {
  it('lists both locales and points x-default at German', () => {
    expect(languageAlternates('/kontakt', ORIGIN)).toEqual({
      de: `${ORIGIN}/de/kontakt`,
      en: `${ORIGIN}/en/contact`,
      'x-default': `${ORIGIN}/de/kontakt`,
    });
  });
});

describe('pageMetadata', () => {
  it('sets canonical, hreflang and Open Graph for the page and locale', async () => {
    const meta = await pageMetadata('en', '/kontakt', {
      title: 'Contact',
      description: 'Talk to us',
    });

    expect(meta.title).toBe('Contact');
    expect(meta.description).toBe('Talk to us');
    expect(meta.alternates?.canonical).toBe('http://localhost:3000/en/contact');
    expect(meta.alternates?.languages).toMatchObject({
      de: 'http://localhost:3000/de/kontakt',
      en: 'http://localhost:3000/en/contact',
      'x-default': 'http://localhost:3000/de/kontakt',
    });
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      siteName: 'Vorchain',
      title: 'Contact',
      description: 'Talk to us',
      locale: 'en_GB',
      alternateLocale: ['de_DE'],
    });
  });

  it('leaves title and description to the layout on the landing page but still shares the site copy in Open Graph', async () => {
    const meta = await pageMetadata('de', '/');

    expect(meta).not.toHaveProperty('title');
    expect(meta).not.toHaveProperty('description');
    expect(meta.openGraph).toMatchObject({
      title: de.metadata.title,
      description: de.metadata.description,
      url: 'http://localhost:3000/de',
    });
  });
});

describe('localeFrom', () => {
  it('returns a supported locale', async () => {
    await expect(localeFrom(Promise.resolve({ locale: 'en' }))).resolves.toBe('en');
  });

  it('answers any other locale with a 404', async () => {
    await expect(localeFrom(Promise.resolve({ locale: 'fr' }))).rejects.toThrow('404');
  });
});
