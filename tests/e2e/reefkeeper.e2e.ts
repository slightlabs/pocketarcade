import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('Reefkeeper: bring the first reef back to life', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/reefkeeper');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.keyboard.press('Space'); // open reef 1, on the grazers' list
  const tap = async (x: number, y: number) => {
    const box = (await page.locator('canvas').boundingBox())!;
    await page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
  };
  await tap(300, 540); // add tangs
  await page.keyboard.press('1'); // things that grow: staghorn first
  await tap(300, 540);
  await page.keyboard.press('q'); // faster
  await page.keyboard.press('e'); // play
  const won = page.getByText(/Reef 1 · ★[123]/).first();
  // Plant with whatever the reef earns, until the season ends.
  for (let k = 0; k < 18 && !(await won.isVisible()); k++) {
    await tap(300, 540);
    await page.waitForTimeout(450);
  }
  await expect(won).toBeVisible({ timeout: 10_000 });
  await page.reload();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(won).toBeVisible();
  check();
});
