import { expect, test, type Page, type Request } from '@playwright/test';
import { generateScaleDataset } from '@vorchain/sample-data/scale';

import de from '../messages/de.json' with { type: 'json' };

/**
 * Large uploads (backlog V-13b): progress, cancel, a paged result table and a responsive page.
 * CI runs 200 000 demand rows (8.4 MB); `E2E_LARGE_ROWS=1000000` runs the 42 MB case locally.
 */
const ROWS = Number(process.env.E2E_LARGE_ROWS ?? 200_000);

/** Backlog P1-27: a click must be handled this fast while the analysis runs. */
const CLICK_BUDGET_MS = 100;

/**
 * Guard for the rest of the load: no single task may hold up a click longer than this. Looser than
 * the click budget because a task's wall time doubles on a busy machine (measured 54 to 66 ms on
 * its own, up to 107 ms with the whole suite running).
 */
const READING_TASK_BUDGET_MS = 200;

/** The longest a single task may block the page (Long Tasks API reports tasks above 50 ms). */
const LONG_TASK_BUDGET_MS = ROWS >= 1_000_000 ? 1000 : 500;

test.setTimeout(240_000);

function largeFiles() {
  const dataset = generateScaleDataset({
    materials: Math.round(ROWS / 5),
    demandRows: ROWS,
    seed: 2026,
  });
  return {
    asOf: dataset.asOf,
    files: dataset.files.map(({ name, content }) => ({
      name,
      mimeType: 'text/csv',
      buffer: Buffer.from(content, 'utf8'),
    })),
  };
}

/**
 * Records the page's long tasks. `longestSince(mark)` is the longest one that started after `mark`
 * (a `performance.now()` value): Playwright's own transfer of the files into the page is a long
 * task too, but it is the test harness and not the app, so the check starts when it is done.
 */
async function watchLongTasks(page: Page) {
  await page.evaluate(() => {
    const tasks: [number, number][] = [];
    (window as unknown as { __longTasks: [number, number][] }).__longTasks = tasks;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) tasks.push([entry.startTime, entry.duration]);
    }).observe({ type: 'longtask', buffered: true });
  });
  return {
    mark: () => page.evaluate(() => performance.now()),
    longestSince: (mark: number) =>
      page.evaluate(
        (from) =>
          Math.max(
            0,
            ...(window as unknown as { __longTasks: [number, number][] }).__longTasks
              .filter(([start]) => start >= from)
              .map(([, duration]) => duration),
          ),
        mark,
      ),
  };
}

/**
 * Records, for the next click, the time from the input event until it has passed the app's own
 * handlers (a bubble listener on `window` runs after React's), and whether the progressbar was
 * still shown then.
 */
async function watchNextClick(page: Page) {
  await page.evaluate(() => {
    window.addEventListener(
      'click',
      (event) => {
        (window as unknown as { __click: { ms: number; busy: boolean } }).__click = {
          ms: performance.now() - event.timeStamp,
          busy: document.querySelector('progress') !== null,
        };
      },
      { once: true },
    );
  });
  return () =>
    page.evaluate(() => (window as unknown as { __click: { ms: number; busy: boolean } }).__click);
}

/**
 * The longest task that started while the progressbar was in the page. The single click below is
 * one sample at the start of the load; this covers the rest of it, since a click waits at most as
 * long as the task that is running. Both ends are noted in the page: a question from the test
 * would itself wait for a blocked page.
 */
async function watchReading(page: Page) {
  await page.evaluate(() => {
    const read = { from: Infinity, to: Infinity };
    (window as unknown as { __read: typeof read }).__read = read;
    new MutationObserver((_, observer) => {
      const shown = document.querySelector('progress') !== null;
      if (shown && read.from === Infinity) read.from = performance.now();
      if (!shown && read.from !== Infinity) {
        read.to = performance.now();
        observer.disconnect();
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  return () =>
    page.evaluate(() => {
      const w = window as unknown as {
        __read: { from: number; to: number };
        __longTasks: [number, number][];
      };
      const { from, to } = w.__read;
      const during = w.__longTasks.filter(([start]) => start >= from && start < to);
      return { ended: to !== Infinity, longest: Math.max(0, ...during.map(([, ms]) => ms)) };
    });
}

async function openDemo(page: Page) {
  const sent: { method: string; url: string; body: string | null }[] = [];
  let ready = false;
  page.context().on('request', (request: Request) => {
    if (ready)
      sent.push({ method: request.method(), url: request.url(), body: request.postData() });
  });
  await page.goto('/de/demo');
  await page.waitForLoadState('networkidle');
  ready = true;
  return sent;
}

test.describe('a large upload', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Long Tasks API: Chromium only');
  // Why serial: both tests load a very large file; running them side by side
  // starves the main thread and makes the long-task budget flaky.
  test.describe.configure({ mode: 'serial' });

  test('shows progress, pages the result and keeps the page responsive', async ({ page }) => {
    const sent = await openDemo(page);
    const tasks = await watchLongTasks(page);
    const { files, asOf } = largeFiles();
    // Both are prepared before the upload: the load is over in about a second on a fast machine,
    // too soon for a locator round trip after the progressbar shows up.
    const themeToggle = page.getByRole('button', { name: de.theme.toggle });
    const toggle = await themeToggle.boundingBox();
    expect(toggle).not.toBeNull();
    const clickResult = await watchNextClick(page);
    const readingResult = await watchReading(page);

    // Not awaited before the click: `setInputFiles` can return when the read is nearly done.
    const upload = page.getByTestId('file-input').setInputFiles(files);
    await page.getByRole('progressbar', { name: de.demo.status.progressLabel }).waitFor();
    await page.mouse.click(
      (toggle?.x ?? 0) + (toggle?.width ?? 0) / 2,
      (toggle?.y ?? 0) + (toggle?.height ?? 0) / 2,
    );
    await upload;
    const afterUpload = await tasks.mark();
    await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');
    const click = await clickResult();
    console.info(
      `${String(ROWS)} rows: click during analysis handled in ${click.ms.toFixed(0)} ms`,
    );
    test.info().annotations.push({ type: 'click-ms', description: click.ms.toFixed(0) });
    expect(click.busy, 'the analysis was still running').toBe(true);
    expect(click.ms).toBeLessThan(CLICK_BUDGET_MS);
    await expect(page.getByRole('status')).toHaveText(de.demo.status.complete, {
      timeout: 120_000,
    });
    const reading = await readingResult();
    test
      .info()
      .annotations.push({ type: 'reading-task-ms', description: reading.longest.toFixed(0) });
    console.info(
      `${String(ROWS)} rows: longest task while reading ${reading.longest.toFixed(0)} ms`,
    );
    expect(reading.ended, 'the load has finished').toBe(true);
    expect(reading.longest).toBeLessThan(READING_TASK_BUDGET_MS);
    await page.getByLabel(de.demo.settings.asOf).fill(asOf);

    const region = page.getByRole('region', { name: de.demo.report.table.region });
    await expect(region.getByRole('rowheader').first()).toBeVisible({ timeout: 120_000 });
    const total = Number(await region.getByRole('table').getAttribute('data-total'));
    expect(total).toBeGreaterThan(250); // more than the print limit, so the table is paged
    await expect(region.getByRole('rowheader')).toHaveCount(10);

    await page.getByRole('button', { name: /weitere anzeigen/ }).click();
    await expect(region.getByRole('rowheader')).toHaveCount(110);

    const longestTask = await tasks.longestSince(afterUpload);
    test
      .info()
      .annotations.push({ type: 'longest-task-ms', description: String(Math.round(longestTask)) });
    expect(longestTask).toBeLessThan(LONG_TASK_BUDGET_MS);
    // Privacy (ADR-0003): nothing left the page, not even in a URL.
    const origin = new URL(page.url()).origin;
    for (const request of sent) {
      expect(request.method, request.url).toBe('GET');
      expect(request.body, request.url).toBeNull();
      expect(new URL(request.url).origin, request.url).toBe(origin);
    }
  });

  test('cancel stops the load and a new load works afterwards', async ({ page }) => {
    await openDemo(page);
    const { files } = largeFiles();

    await page.getByTestId('file-input').setInputFiles(files);
    await page.getByRole('button', { name: de.demo.status.cancel }).click();

    await expect(page.getByRole('status')).toHaveText(de.demo.status.cancelled);
    await expect(page.getByRole('progressbar')).toHaveCount(0);

    await page.getByRole('button', { name: de.demo.dataSource.loadSample }).click();
    await expect(page.getByRole('status')).toHaveText(de.demo.status.complete);
  });
});
