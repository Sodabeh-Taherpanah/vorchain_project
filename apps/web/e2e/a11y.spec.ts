/**
 * Accessibility gate (V-15): axe limited to the WCAG 2.2 AA rule set, run on every page in both
 * locales and colour schemes, on the demo in each state, and at a 360 px viewport (reflow).
 * Unlike the other specs this one fails on ANY impact (minor and moderate too), so a WCAG 2.2 AA
 * issue cannot be waved through as "not serious". Keyboard behaviour is checked separately,
 * because axe cannot judge focus order.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import golden from '../../../reference/python-prototype/golden/sample_data_de.json' with { type: 'json' };
import de from '../messages/de.json' with { type: 'json' };
import en from '../messages/en.json' with { type: 'json' };

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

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
] as const;

/** axe measures colour contrast as rendered, so wait for running fade/slide animations first. */
async function animationsFinished(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
}

async function expectNoWcagViolations(page: Page) {
  await animationsFinished(page);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(
    violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      targets: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
}

test.describe('WCAG 2.2 AA (axe, all impacts)', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const path of PAGES) {
      test(`${path} (${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);

        await expectNoWcagViolations(page);
      });
    }
  }

  test('pages stay accessible at 360 px (reflow)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of PAGES) {
      await page.goto(path);
      await expectNoWcagViolations(page);
    }
  });
});

test.describe('WCAG 2.2 AA on the demo states', () => {
  for (const locale of ['de', 'en'] as const) {
    const messages = locale === 'de' ? de : en;
    for (const colorScheme of ['light', 'dark'] as const) {
      for (const state of ['results', 'drawer open'] as const) {
        test(`/${locale}/demo ${state} (${colorScheme})`, async ({ page }) => {
          // axe walks the whole results table; that alone can take 10 s on a slow runner.
          test.setTimeout(60_000);
          await page.emulateMedia({ colorScheme });
          await page.goto(`/${locale}/demo`);
          await page.getByRole('button', { name: messages.demo.dataSource.loadSample }).click();
          await expect(
            page
              .getByRole('region', { name: messages.demo.report.table.region })
              .getByRole('table'),
          ).toBeVisible();

          if (state === 'drawer open') {
            const [first] = golden.exceptions;
            if (first === undefined) throw new Error('golden file has no exceptions');
            await page
              .getByRole('button', {
                name: messages.demo.report.table.details.replace('{materialId}', first.material_id),
              })
              .click();
            await expect(page.getByRole('dialog').locator('.recharts-line-curve')).toHaveCount(2);
          }

          await expectNoWcagViolations(page);
        });
      }
    }
  }
});

test.describe('keyboard', () => {
  test('the first Tab stop is the skip link and it moves focus to <main>', async ({ page }) => {
    await page.goto('/de');
    await page.keyboard.press('Tab');

    const skip = page.getByRole('link', { name: de.layout.skipLink });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('every focused element on /de shows a visible focus indicator', async ({ page }) => {
    await page.goto('/de');
    // Bounded walk through the tab order; the landing page has far fewer stops than 40.
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab');
      const state = await page.evaluate(() => {
        const el = document.activeElement;
        if (el === null || el === document.body) return 'body';
        const style = getComputedStyle(el);
        const outlined = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
        const shadowed = style.boxShadow !== 'none';
        return outlined || shadowed ? 'visible' : `hidden: ${el.outerHTML.slice(0, 120)}`;
      });
      if (state === 'body') break;
      expect(state).toBe('visible');
    }
  });

  test('Escape closes the drawer and returns focus to the row button', async ({ page }) => {
    await page.goto('/de/demo');
    await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
    const [first] = golden.exceptions;
    if (first === undefined) throw new Error('golden file has no exceptions');
    const opener = page.getByRole('button', {
      name: de.demo.report.table.details.replace('{materialId}', first.material_id),
    });
    await opener.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

test.describe('reduced motion', () => {
  test('the demo drawer does not animate when the visitor prefers reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/de/demo');
    await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
    const [first] = golden.exceptions;
    if (first === undefined) throw new Error('golden file has no exceptions');
    await page
      .getByRole('button', {
        name: de.demo.report.table.details.replace('{materialId}', first.material_id),
      })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.effect?.getTiming().iterations !== Infinity &&
              Number(a.effect?.getComputedTiming().activeDuration) > 50,
          ).length,
    );
    expect(running).toBe(0);
  });
});
