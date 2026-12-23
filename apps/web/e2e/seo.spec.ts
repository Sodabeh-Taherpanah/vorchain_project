import { expect, test } from '@playwright/test';

const PAGES = [
  ['/de', '/en', 'de'],
  ['/en', '/de', 'en'],
  ['/de/demo', '/en/demo', 'de'],
  ['/en/demo', '/de/demo', 'en'],
  ['/de/kontakt', '/en/contact', 'de'],
  ['/en/contact', '/de/kontakt', 'en'],
  ['/de/impressum', '/en/legal-notice', 'de'],
  ['/de/datenschutz', '/en/privacy', 'de'],
] as const;

test.describe('canonical and hreflang', () => {
  for (const [path, otherPath, lang] of PAGES) {
    test(`${path} has one canonical and hreflang links for de, en and x-default`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);

      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveCount(1);
      // The origin is the build-time `NEXT_PUBLIC_SITE_URL`, not the e2e port, so compare the path.
      const href = (await canonical.getAttribute('href')) ?? '';
      expect(new URL(href).pathname).toBe(path);

      const entries = await page
        .locator('link[rel="alternate"][hreflang]')
        .evaluateAll((links) =>
          links.map((l): [string, string] => [
            l.getAttribute('hreflang') ?? '',
            new URL(l.getAttribute('href') ?? '').pathname,
          ]),
        );
      const alternates = new Map(entries);
      expect([...alternates.keys()].sort()).toEqual(['de', 'en', 'x-default']);
      expect(alternates.get('x-default')).toBe(alternates.get('de'));
      expect([...alternates.values()]).toContain(otherPath);
    });
  }
});

test('builds without a production flag are hidden from search engines', async ({
  page,
  request,
}) => {
  await page.goto('/de');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /');
  expect(robots).not.toContain('Sitemap:');
});

test('the sitemap lists every page in both locales with alternates', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
  const xml = await response.text();

  expect(xml.match(/<loc>/g)).toHaveLength(10);
  expect(xml).toContain('/de/kontakt</loc>');
  expect(xml).toContain('/en/contact</loc>');
  expect(xml).toContain('hreflang="x-default"');
});

test('pages carry their own title and Open Graph tags', async ({ page }) => {
  await page.goto('/en/contact');
  await expect(page).toHaveTitle(/^Contact \| Vorchain$/);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_GB');
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(1);
});

for (const locale of ['de', 'en'] as const) {
  test(`/${locale} embeds valid JSON-LD for the organization, the app and the FAQ`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);

    const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(raw).toHaveLength(1);
    const graph = (JSON.parse(raw[0] ?? '{}') as { '@graph': { '@type': string }[] })['@graph'];
    expect(graph.map((node) => node['@type'])).toEqual([
      'Organization',
      'SoftwareApplication',
      'FAQPage',
    ]);

    // The structured data must not say anything the visible FAQ does not.
    const faq = graph.find((node) => node['@type'] === 'FAQPage') as unknown as {
      mainEntity: { name: string }[];
    };
    const visible = await page.locator('#faq').innerText();
    expect(faq.mainEntity.length).toBeGreaterThan(0);
    for (const { name } of faq.mainEntity) expect(visible).toContain(name);
  });
}

for (const path of ['/de', '/en', '/de/demo', '/en/demo']) {
  test(`${path} advertises an Open Graph image that serves as a PNG`, async ({ page, request }) => {
    await page.goto(path);
    const content = await page.locator('meta[property="og:image"]').getAttribute('content');
    // The origin is the build-time site URL; fetch the same path from the test server.
    const response = await request.get(new URL(content ?? '').pathname);

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
    expect((await response.body()).subarray(1, 4).toString()).toBe('PNG');
  });
}
