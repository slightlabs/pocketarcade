import { expect, test } from '@playwright/test';
import { DAILY_IDS, watchErrors } from './helpers';

/** The start-screen picture of a puzzle (before the clock runs). */
const snapshot = (page: import('@playwright/test').Page) =>
  page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());

test('there are daily puzzles', () => {
  expect(DAILY_IDS.length).toBeGreaterThanOrEqual(4);
});

for (const id of DAILY_IDS) {
  test(`${id}: today's daily is the same on every visit, and past days differ`, async ({ page }) => {
    const check = watchErrors(page);
    const open = async (path: string) => {
      await page.goto(path);
      await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
      await expect(page.locator('.daily-note')).toBeVisible();
      await page.waitForTimeout(300);
      return snapshot(page);
    };
    const first = await open(`./#/daily/${id}`);
    await page.goto('./#/');
    const again = await open(`./#/daily/${id}`);
    expect(again).toBe(first);
    const past = await open(`./#/daily/${id}/2026-06-15`);
    expect(past).not.toBe(first);
    await expect(page.getByText(/The puzzle everyone got on/)).toBeVisible();
    check();
  });
}
