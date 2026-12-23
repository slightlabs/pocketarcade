import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

const seed = (key: string, value: unknown) => [`pocketarcade:v1:${key}`, JSON.stringify(value)] as const;

test('game titles follow the language everywhere', async ({ page }) => {
  const check = watchErrors(page);
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), seed('preferences', { language: 'es' }));
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), seed('recent', ['chess']));
  await page.goto('./#/');
  await expect(page.getByRole('region', { name: 'Seguir jugando' }).getByRole('link', { name: /Ajedrez/ })).toBeVisible();
  await page.goto('./#/play/chess');
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Ajedrez' })).toBeVisible(); // phones hide the h1
  await expect(page).toHaveTitle(/Ajedrez/);
  check();
});

test('when storage is full, old scores stay and the player is warned', async ({ page }) => {
  const check = watchErrors(page);
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), seed('scores', { snake: 4321 }));
  await page.goto('./#/');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.evaluate(() => (location.hash = '#/play/snake'));
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await expect(page.getByText(/storage for this site is full/)).toBeVisible();
  await expect(page.locator('.hud-scores')).toContainText('4321');
  check();
});

test('home cards get their drawings', async ({ page }) => {
  await page.goto('./#/');
  // More than the plain background rectangle of an empty one.
  const shapes = () => page.locator('.game-card .preview svg').evaluateAll((all) => all.map((s) => s.querySelectorAll('*').length));
  await expect.poll(async () => Math.min(...(await shapes()))).toBeGreaterThan(1);
  expect((await shapes()).length).toBeGreaterThan(100);
});

test('a backup restores scores after the data is lost', async ({ page }, info) => {
  const check = watchErrors(page);
  await page.goto('./#/settings');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), seed('scores', { snake: 4321 }));
  await page.reload();
  const saving = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save a backup' }).click();
  const file = info.outputPath('backup.json');
  await (await saving).saveAs(file);
  expect(JSON.parse(readFileSync(file, 'utf8')).data.scores).toEqual({ snake: 4321 });

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByText('No best scores yet')).toBeVisible();
  const input = page.getByLabel('Restore a backup…');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"not":"ours"}') });
  await expect(page.getByText(/not a PocketArcade backup/)).toBeVisible();
  await input.setInputFiles(file);
  await expect(page.getByText(/best scores in 1 game\. It replaces/)).toBeVisible();
  await page.getByRole('button', { name: 'Yes, replace everything' }).click();
  await expect(page.getByText('Backup restored.')).toBeVisible();
  await expect(page.locator('.score-list')).toContainText('4,321');
  check();
});

test('a starred game appears under Favourites', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/');
  const row = page.getByRole('region', { name: 'Favourites' });
  await expect(row).toHaveCount(0);
  const star = page.getByRole('button', { name: 'Favourite: Snake', exact: true }).first();
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await row.getByRole('link', { name: 'Snake' }).click();
  const onStart = page.getByRole('dialog').getByRole('button', { name: 'Favourite: Snake' });
  await expect(onStart).toHaveAttribute('aria-pressed', 'true');
  await onStart.click();
  await page.goto('./#/');
  await expect(row).toHaveCount(0);
  check();
});

test('slow mode slows real-time games only, with their own best scores', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/settings');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), seed('scores', { snake: 4321, 'snake:slow50': 77 }));
  await page.getByLabel(/Game speed/).selectOption('0.5');
  await page.goto('./#/play/snake');
  await expect(page.getByText(/runs at 50% speed/)).toBeVisible();
  await expect(page.locator('.hud-scores')).toContainText('77');
  await page.goto('./#/play/chess');
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await expect(page.getByText(/50% speed/)).toHaveCount(0);
  check();
});

test('Surprise me opens a game that was not played lately', async ({ page }) => {
  const check = watchErrors(page);
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), seed('recent', ['snake', 'chess']));
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await expect(page).toHaveURL(/#\/play\/(?!snake$|chess$)[a-z0-9-]+$/);
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  check();
});

test('the game-over screen suggests three more games', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/block-drop');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const more = page.getByRole('region', { name: 'More like this' });
  await expect(async () => {
    await page.keyboard.press('Space'); // hard drops until the stack reaches the top
    await expect(more).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 30_000, intervals: [50] });
  const links = more.getByRole('link');
  await expect(links).toHaveCount(3);
  const title = (await links.first().textContent())!;
  await links.first().click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  check();
});
