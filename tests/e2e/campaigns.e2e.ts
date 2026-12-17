import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { canvasHasDrawing, watchErrors } from './helpers';

// Every game built on the shared campaign kit, found by its import.
const dir = new URL('../../src/games/', import.meta.url);
const ids = readdirSync(dir).filter((id) => {
  try {
    return readFileSync(new URL(`${id}/index.ts`, dir), 'utf8').includes('shared/campaign');
  } catch {
    return false;
  }
});

for (const id of ids) test(`campaign: ${id} plays by touch and keyboard, and saves`, async ({ page }) => {
  const check = watchErrors(page);
  await page.goto(`./#/play/${id}`);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const status = page.getByText(/^Level \d+ · ★\d+$/).first();
  await expect(status).toBeVisible();
  const tap = async (x: number, y: number) => {
    const box = (await page.locator('canvas').boundingBox())!;
    await page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
  };
  await page.keyboard.press('Space'); // level 1, which opens the rules the first time
  await tap(180, 603); // got it
  // Poke at everything: squares, buttons and the keyboard. Nothing may break.
  for (let k = 0; k < 30; k++) {
    await tap(20 + ((k * 73) % 320), 60 + ((k * 131) % 560));
    if (k % 3 === 0) await page.keyboard.press(['ArrowUp', 'ArrowLeft', 'KeyE', 'ArrowDown', 'Space'][k % 5]!);
    await page.waitForTimeout(60);
  }
  expect(await canvasHasDrawing(page)).toBe(true);
  const saved = await page.evaluate((g) => Object.entries(localStorage).find(([k]) => k.endsWith(`${g}:progress`))?.[1] ?? '', id);
  expect(saved).toContain('"seen":true');
  await page.reload();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(status).toBeVisible();
  check();
});
