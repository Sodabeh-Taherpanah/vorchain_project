/**
 * Contact form (P1-25): happy path, localized validation errors, and a submission with JavaScript
 * switched off. The server runs with `MAIL_TRANSPORT=memory`, so nothing is ever sent. Each test
 * posts from its own fake IP (`x-forwarded-for`), so the per-IP rate limit never leaks between
 * tests or between local re-runs against a reused server.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import de from '../messages/de.json' with { type: 'json' };
import en from '../messages/en.json' with { type: 'json' };

const PAGES = {
  de: { path: '/de/kontakt', t: de.contact },
  en: { path: '/en/contact', t: en.contact },
} as const;

const uniqueIp = () =>
  `10.${String(Math.floor(Math.random() * 250))}.${String(Date.now() % 250)}.7`;

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': uniqueIp() });
});

async function fillValid(page: Page, labels: typeof de.contact.fields) {
  await page.getByLabel(labels.name).fill('Erika Muster');
  await page.getByLabel(labels.company).fill('Muster Metallbau GmbH');
  await page.getByLabel(labels.email).fill('erika@muster.example');
  await page.getByLabel(labels.message).fill('Wir möchten unsere Liefertermine prüfen lassen.');
  await page.getByRole('checkbox').check();
  // A person needs more than 3 s for this form; the e2e run must not wait that long.
  await page.locator('input[name="startedAt"]').evaluate((input: HTMLInputElement) => {
    input.value = String(Date.now() - 60_000);
  });
}

for (const [locale, { path, t }] of Object.entries(PAGES)) {
  test.describe(`contact form (${locale})`, () => {
    test('a valid request shows the confirmation', async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible();
      await fillValid(page, t.fields);
      await page.getByRole('button', { name: t.submit }).click();
      await expect(page.getByRole('status')).toHaveText(t.status.successBody);
      await expect(page.getByRole('button', { name: t.submit })).toHaveCount(0);
    });

    test('an invalid email shows a localized error and focuses the field', async ({ page }) => {
      await page.goto(path);
      await fillValid(page, t.fields);
      await page.getByLabel(t.fields.email).fill('not-an-email');
      await page.getByRole('button', { name: t.submit }).click();

      const email = page.getByLabel(t.fields.email);
      await expect(email).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByText(t.errors.invalidEmail)).toBeVisible();
      await expect(email).toBeFocused();
      // Nothing the visitor typed is lost.
      await expect(page.getByLabel(t.fields.name)).toHaveValue('Erika Muster');
    });

    test('missing consent is reported', async ({ page }) => {
      await page.goto(path);
      await fillValid(page, t.fields);
      await page.getByRole('checkbox').uncheck();
      await page.getByRole('button', { name: t.submit }).click();
      await expect(page.getByText(t.errors.consentRequired)).toBeVisible();
    });

    test('the error state has no accessibility violations', async ({ page }) => {
      await page.goto(path);
      await page.getByRole('button', { name: t.submit }).click();
      await expect(page.getByLabel(t.fields.name)).toHaveAttribute('aria-invalid', 'true');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  });
}

test('a request body far above the form limit is refused and the server keeps serving', async ({
  page,
  request,
}) => {
  await page.goto(PAGES.de.path);
  await fillValid(page, de.contact.fields);
  // The textarea caps typing at 4000 characters, but a script can bypass that; the server must not.
  await page.getByLabel(de.contact.fields.message).evaluate((area: HTMLTextAreaElement) => {
    area.value = 'x'.repeat(60_000);
  });
  await page.getByRole('button', { name: de.contact.submit }).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  expect((await request.get('/api/health')).status()).toBe(200);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the form still posts and shows the confirmation', async ({ page }) => {
    await page.goto(PAGES.de.path);
    const labels = de.contact.fields;
    await page.getByLabel(labels.name).fill('Erika Muster');
    await page.getByLabel(labels.company).fill('Muster Metallbau GmbH');
    await page.getByLabel(labels.email).fill('erika@muster.example');
    await page.getByLabel(labels.message).fill('Wir möchten unsere Liefertermine prüfen lassen.');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: de.contact.submit }).click();
    await expect(page.getByRole('status')).toHaveText(de.contact.status.successBody);
  });
});
