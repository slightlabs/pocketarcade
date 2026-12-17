import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('Tandem: two sets of keys fly the parcel home', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/tandem');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.keyboard.press('Space'); // open level 1
  const hold = async (keys: string[], ms: number) => {
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(ms);
    for (const k of keys) await page.keyboard.up(k);
  };
  // Right until both birds are over the basket, then down into it. Timing varies, so allow a few tries.
  await expect(async () => {
    await page.keyboard.press('e');
    await hold(['d', 'ArrowRight'], 760);
    await page.waitForTimeout(700);
    await hold(['s', 'ArrowDown'], 1700);
    await expect(page.getByText(/Level 1 · ★[12]/).first()).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 45_000 });
  check();
});

test('Tandem: a contest against the computer starts and can be left', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/tandem');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const tap = async (x: number, y: number) => {
    const box = (await page.locator('canvas').boundingBox())!;
    await page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
  };
  await tap(180, 593); // Contests
  await expect(page.getByText('Contests', { exact: true }).first()).toBeVisible();
  await tap(180, 75); // against the computer
  await tap(180, 149);
  await expect(page.getByText('Star Catch').first()).toBeVisible();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('0');
  await expect(page.getByText('Contests', { exact: true }).first()).toBeVisible();
  check();
});
