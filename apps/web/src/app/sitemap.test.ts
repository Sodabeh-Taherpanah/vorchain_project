import { afterEach, describe, expect, it, vi } from 'vitest';

import robots from './robots.ts';
import sitemap from './sitemap.ts';

describe('sitemap', () => {
  const entries = sitemap();

  it('lists every page once per locale (5 routes x 2 locales)', () => {
    expect(entries).toHaveLength(10);
    expect(new Set(entries.map((e) => e.url)).size).toBe(10);
    expect(entries.map((e) => e.url)).toEqual(
      expect.arrayContaining([
        'http://localhost:3000/de',
        'http://localhost:3000/en/demo',
        'http://localhost:3000/de/kontakt',
        'http://localhost:3000/en/contact',
        'http://localhost:3000/de/impressum',
        'http://localhost:3000/en/privacy',
      ]),
    );
  });

  it('gives each entry its hreflang alternates including x-default', () => {
    const contactEn = entries.find((e) => e.url.endsWith('/en/contact'));
    expect(contactEn?.alternates?.languages).toEqual({
      de: 'http://localhost:3000/de/kontakt',
      en: 'http://localhost:3000/en/contact',
      'x-default': 'http://localhost:3000/de/kontakt',
    });
  });
});

describe('robots', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('disallows everything unless the site is declared production', () => {
    expect(robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } });
  });

  it('allows everything and names the sitemap on the production site', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://vorchain.example');
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://vorchain.example/sitemap.xml',
    });
  });
});
