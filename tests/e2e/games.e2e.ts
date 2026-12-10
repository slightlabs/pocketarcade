import { expect, test } from '@playwright/test';
import { canvasHasDrawing, GAME_IDS, watchErrors } from './helpers';

test('the home page lists every game', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/');
  const all = page.getByRole('region', { name: 'All games' });
  // A game can sit in more than one group, so it may be listed more than once.
  for (const id of GAME_IDS) await expect(all.locator(`a[href="#/play/${id}"]`).first()).toBeAttached();
  check();
});

for (const id of GAME_IDS) {
  test(`${id}: loads, starts, takes input and pauses`, async ({ page, isMobile }) => {
    const check = watchErrors(page);
    await page.goto(`./#/play/${id}`);
    const start = page.getByRole('button', { name: 'Start', exact: true });
    await expect(start).toBeVisible();
    await expect(page.getByText('could not be loaded')).toHaveCount(0);
    expect(await canvasHasDrawing(page)).toBe(true);

    await start.click();
    const canvas = page.locator('canvas');
    const box = (await canvas.boundingBox())!;
    // Generic play: taps and drags around the board, then the keyboard.
    for (const [fx, fy] of [
      [0.5, 0.5],
      [0.3, 0.7],
      [0.7, 0.3],
    ] as const) {
      const x = box.x + box.width * fx;
      const y = box.y + box.height * fy;
      if (isMobile) await page.touchscreen.tap(x, y);
      else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 30, y + 10, { steps: 4 });
        await page.mouse.up();
      }
    }
    if (!isMobile) for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', ' ', '5', 'Backspace']) await page.keyboard.press(key);
    await page.waitForTimeout(800);
    expect(await canvasHasDrawing(page)).toBe(true);

    // Pausing works unless the random input ended the game (a mine, a crash…), which can
    // happen at any moment, so accept either outcome at every step.
    const gameOver = page.getByRole('heading', { name: /game over/i });
    const pause = page.getByRole('button', { name: /pause/i }).first();
    const resume = page.locator('.overlay').getByRole('button', { name: 'Resume' });
    if (!(await gameOver.count()) && (await pause.isEnabled())) {
      await pause.click({ timeout: 3000 }).catch(() => {});
      await expect(resume.or(gameOver)).toBeVisible();
      if (await resume.count()) await resume.click();
    }
    check();
  });
}

test('word games take typed letters, and P types instead of pausing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a keyboard');
  const check = watchErrors(page);
  await page.goto('./#/play/daily-five');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const before = await page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.keyboard.type('pm');
  await page.waitForTimeout(300);
  await expect(page.locator('.overlay').getByRole('button', { name: 'Resume' })).toHaveCount(0);
  expect(await page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before);
  await page.keyboard.press('Escape');
  await expect(page.locator('.overlay').getByRole('button', { name: 'Resume' })).toBeVisible();
  check();
});
