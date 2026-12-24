import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

/** Games whose stages need no snapshot, with the status line on stage 3. */
const GAMES: [string, RegExp][] = [
  ['brick-breaker', /Level 3 ·/],
  ['paddle-tour', /Set 3 ·/],
  ['lumo-leap', /World 3\/5/],
  ['dino-chomp', /World 1-3/],
  ['ember-front', /Battle 3\/8/],
];

for (const [id, third] of GAMES) test(`stages: ${id} starts from a reached stage`, async ({ page }) => {
  const check = watchErrors(page);
  await page.goto(`./#/play/${id}`);
  const start = page.getByRole('button', { name: 'Start', exact: true });
  const from = page.getByLabel('Start from');
  await expect(start).toBeVisible();
  await expect(from).toHaveCount(0); // nothing to choose yet
  await page.evaluate((g) => localStorage.setItem(`pocketarcade:v1:stages:${g}`, JSON.stringify({ at: 3, open: { 2: null, 3: null } })), id);
  await page.reload();
  await expect(from).toHaveValue('3');
  await expect(page.locator('.hud-status')).toHaveText(third);
  // Another difficulty has its own stages.
  await page.getByText('Hard', { exact: true }).click();
  await expect(from).toHaveCount(0);
  await page.getByText('Normal', { exact: true }).click();
  await expect(from).toHaveValue('3');
  // An earlier choice is used, and remembered.
  await from.selectOption('1');
  await start.click();
  await expect(page.locator('.hud-status')).not.toHaveText(third);
  await page.keyboard.press('Escape');
  await expect(from).toHaveValue('1');
  await from.selectOption('3');
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.locator('.hud-status')).toHaveText(third);
  check();
});

/** Games that save mid-run, with another option to switch to and the default one. */
for (const [id, other, usual] of [['crownfall', 'Hard', 'Normal'], ['deepdelve', 'Rogue', 'Warrior'], ['cannon-crest', 'Easy', 'Normal']] as const)
  test(`switching option and back keeps an unfinished game: ${id}`, async ({ page }) => {
    const check = watchErrors(page);
    const run = () => page.evaluate((g) => {
      const k = Object.keys(localStorage).find((x) => new RegExp(`:${g}:(save:normal|run:warrior)$`).test(x));
      const v = k ? JSON.parse(localStorage.getItem(k)!) : null;
      return v && JSON.stringify(v.g?.hexes ?? v.map ?? v.ground);
    }, id);
    const leave = async () => {
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').getByRole('link', { name: 'Back to arcade' }).click();
      await expect(page.locator('canvas')).toHaveCount(0); // the game has closed, and saved
    };
    await page.goto(`./#/play/${id}`);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await leave();
    await page.goto(`./#/play/${id}`);
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
    const before = await run();
    expect(before).toBeTruthy();
    await page.getByText(other, { exact: true }).click();
    expect(await run()).toBe(before);
    await page.getByText(usual, { exact: true }).click();
    expect(await run()).toBe(before);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await leave();
    expect(await run()).toBe(before);
    check();
  });
