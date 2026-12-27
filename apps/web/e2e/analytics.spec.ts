/**
 * Cookieless analytics (P1-26, ADR-0012). The e2e build has no script id, so no real analytics
 * script is on the page; instead `window.plausible` is replaced by a stand-in that records exactly
 * what the call sites pass and posts it to a stubbed same-origin endpoint, like the real script
 * would. That checks the funnel wiring and, together with the upload below, that no demo data can
 * reach the analytics request. Script injection and the proxy rewrites are unit-tested.
 */
import { readFileSync, readdirSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';

import de from '../messages/de.json' with { type: 'json' };

const PRIVACY_FIXTURES = new URL('./fixtures/privacy/', import.meta.url);

interface Seen {
  calls: string[][];
  posts: { url: string; body: string }[];
}

async function installAnalyticsStub(page: Page): Promise<Seen> {
  const seen: Seen = { calls: [], posts: [] };
  await page.exposeFunction('recordPlausibleCall', (args: string[]) => {
    seen.calls.push(args);
  });
  await page.addInitScript(() => {
    const w = window as unknown as {
      recordPlausibleCall: (args: string[]) => void;
      plausible: (...args: string[]) => void;
    };
    w.plausible = (...args: string[]) => {
      w.recordPlausibleCall(args);
      void fetch('/ev/api/event', {
        method: 'POST',
        headers: { 'content-type': 'text/plain' },
        body: JSON.stringify({ n: args[0], u: location.href }),
      });
    };
  });
  await page.route('**/ev/api/event', async (route) => {
    seen.posts.push({ url: route.request().url(), body: route.request().postData() ?? '' });
    await route.fulfill({ status: 202, body: 'ok' });
  });
  return seen;
}

test('loading the sample counts demo_started and demo_completed once, with only the name', async ({
  page,
}) => {
  const seen = await installAnalyticsStub(page);
  await page.goto('/de/demo');
  await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
  await expect(page.locator('table[data-total]')).toBeVisible();

  // A settings change re-runs the analysis, but the funnel must not count it again.
  await page.getByLabel(de.demo.settings.horizon).fill('14');
  await expect(page.locator('table[data-total]')).toBeVisible();

  await expect.poll(() => seen.calls).toEqual([['demo_started'], ['demo_completed']]);
  const events = seen.posts.map((post) => JSON.parse(post.body) as { n: string; u: string });
  expect(events.map((event) => event.n)).toEqual(['demo_started', 'demo_completed']);
  for (const event of events) expect(event.u).toMatch(/\/de\/demo$/u);
});

test('an uploaded file never reaches an analytics request', async ({ page }) => {
  const seen = await installAnalyticsStub(page);
  await page.goto('/de/demo');
  await page.waitForLoadState('networkidle');
  const files = readdirSync(PRIVACY_FIXTURES).map((name) => ({
    name,
    mimeType: 'text/csv',
    buffer: readFileSync(new URL(name, PRIVACY_FIXTURES)),
  }));
  await page.getByTestId('file-input').setInputFiles(files);
  await expect(page.locator('table[data-total]')).toBeVisible();

  await expect.poll(() => seen.calls).toEqual([['demo_started'], ['demo_completed']]);
  // Every request body is exactly {n, u}: a name and the page address, nothing from the files.
  for (const post of seen.posts) {
    expect(Object.keys(JSON.parse(post.body) as object).sort()).toEqual(['n', 'u']);
    for (const file of files) {
      // Every cell of the upload with some length (names, ids, dates) must be absent.
      const cells = file.buffer
        .toString('utf8')
        .split(/[;\n\r]/u)
        .map((cell) => cell.trim())
        .filter((cell) => cell.length > 5);
      expect(cells.length).toBeGreaterThan(0);
      for (const cell of cells) expect(post.body).not.toContain(cell);
    }
  }
});

test('a successful contact request counts contact_submitted without its content', async ({
  page,
  context,
}) => {
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': `10.${String(Date.now() % 250)}.77.3` });
  const seen = await installAnalyticsStub(page);
  await page.goto('/de/kontakt');
  const labels = de.contact.fields;
  await page.getByLabel(labels.name).fill('Erika Muster');
  await page.getByLabel(labels.company).fill('Muster Metallbau GmbH');
  await page.getByLabel(labels.email).fill('erika@muster.example');
  await page.getByLabel(labels.message).fill('Wir möchten unsere Liefertermine prüfen lassen.');
  await page.getByRole('checkbox').check();
  await page.locator('input[name="startedAt"]').evaluate((input: HTMLInputElement) => {
    input.value = String(Date.now() - 60_000);
  });
  await page.getByRole('button', { name: de.contact.submit }).click();
  await expect(page.getByRole('status')).toBeVisible();

  await expect.poll(() => seen.calls).toEqual([['contact_submitted']]);
  const bodies = seen.posts.map((post) => post.body).join('');
  expect(bodies).not.toContain('Muster');
  expect(bodies).not.toContain('erika@');
});

test('without the stand-in nothing is sent: the default build has no analytics', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/ev/')) sent.push(request.url());
  });
  await page.goto('/de/demo');
  await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
  await expect(page.locator('table[data-total]')).toBeVisible();
  expect(sent).toEqual([]);
});
