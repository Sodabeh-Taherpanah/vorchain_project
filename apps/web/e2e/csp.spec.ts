/**
 * Content Security Policy and security headers (V-16, AGENTS.md §3). Runs against `next start`,
 * so it sees the real production headers. The policy must be strict AND not break the app: the
 * demo loads its Web Worker, analyses the sample and opens the drawer with zero violations.
 */
import { expect, test, type Page } from '@playwright/test';

import de from '../messages/de.json' with { type: 'json' };

/** Collects `securitypolicyviolation` events the browser raises on the page. */
async function trackViolations(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      w.__csp.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  return () => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
}

const PAGES = [
  '/de',
  '/de/demo',
  '/de/kontakt',
  '/de/impressum',
  '/de/datenschutz',
  '/en',
  '/en/demo',
  '/en/contact',
  '/en/legal-notice',
  '/en/privacy',
  '/de/xyz',
  '/en/xyz',
];

test.describe('security headers', () => {
  for (const path of ['/de', '/en', '/de/kontakt', '/en/demo']) {
    test(`${path} sends a strict CSP and the hardening headers`, async ({ request }) => {
      const response = await request.get(path);
      const headers = response.headers();
      const csp = headers['content-security-policy'] ?? '';
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).not.toContain('unsafe-eval');
      expect(headers['strict-transport-security']).toBe('max-age=31536000');
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['permissions-policy']).toContain('camera=()');
    });
  }

  test('only the demo may connect to a model host', async ({ request }) => {
    const demo = (await request.get('/de/demo')).headers()['content-security-policy'] ?? '';
    const landing = (await request.get('/de')).headers()['content-security-policy'] ?? '';
    expect(demo).toMatch(/connect-src [^;]*https:/);
    expect(demo).toContain('http://localhost:*');
    expect(landing).toContain("connect-src 'self'");
    expect(landing).not.toContain('https:');
  });
});

test('the demo runs under the CSP without a single violation', async ({ page }) => {
  const violations = await trackViolations(page);
  await page.goto('/de/demo');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
  await expect(page.getByRole('table').first()).toBeVisible();
  expect(await violations()).toEqual([]);
});

/**
 * The demo's Web Worker has its own policy and raises its own violations; the document listener
 * above never sees them. The listener is prepended to the worker's script (headers unchanged),
 * because zod's `eval` probe runs while the script loads.
 */
test('the demo worker runs under the CSP without a single violation', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'routing a worker script: Chromium only');
  await page.context().route('**/*turbopack-worker*', async (route) => {
    const response = await route.fetch();
    const listener =
      'self.__csp=[];self.addEventListener("securitypolicyviolation",' +
      '(e)=>self.__csp.push(e.violatedDirective+" "+e.blockedURI));\n';
    await route.fulfill({ response, body: listener + (await response.text()) });
  });
  const workerStarted = page.waitForEvent('worker');
  await page.goto('/de/demo');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
  await expect(page.getByRole('table').first()).toBeVisible();
  const worker = await workerStarted;
  // `undefined` (the listener never got in) fails here too, so this cannot pass by accident.
  expect(await worker.evaluate(() => (self as unknown as { __csp?: string[] }).__csp)).toEqual([]);
});

test('every page runs under the CSP without a single violation', async ({ page }) => {
  const violations = await trackViolations(page);
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await violations(), path).toEqual([]);
  }
});
