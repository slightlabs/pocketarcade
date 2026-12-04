import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('home, calendar, settings and about pages render', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Today's puzzles/ })).toBeVisible();

  await page.getByRole('link', { name: /Calendar/ }).click();
  await expect(page.getByRole('heading', { name: 'Daily calendar' })).toBeVisible();

  await page.goto('./#/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.goto('./#/about');
  await expect(page.getByRole('heading', { name: /About/ }).first()).toBeVisible();
  check();
});

test('the category filter narrows the list', async ({ page }) => {
  await page.goto('./#/');
  const all = page.getByRole('region', { name: 'All games' });
  const total = await all.locator('.game-card').count();
  await all.getByRole('radio', { name: 'Cards & tiles' }).check();
  const cards = await all.locator('.game-card').count();
  expect(cards).toBeGreaterThan(0);
  expect(cards).toBeLessThan(total);
});

test('unknown games show a friendly message', async ({ page }) => {
  await page.goto('./#/play/not-a-game');
  await expect(page.getByText('Game not found.')).toBeVisible();
});

test('settings can forget one game\'s best scores', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(
      'pocketarcade:v1:scores',
      JSON.stringify({ snake: 50, 'snake:hard': 20, 'snake:daily:2026-12-04': 70, pong: 30 }),
    );
  });
  await page.goto('./#/settings');
  const list = page.locator('.score-list');
  await expect(list.getByText('Normal: 50 · Hard: 20')).toBeVisible();
  await page.getByRole('button', { name: 'Forget best score for Snake…' }).click();
  await page.getByRole('button', { name: 'Yes, forget' }).click();
  await expect(page.getByRole('status')).toContainText('Forgot your best scores for Snake.');
  await expect(list.getByText('Snake')).toHaveCount(0);
  await expect(list.getByText('Pong vs. CPU')).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('pocketarcade:v1:scores') ?? '{}'));
  expect(stored).toEqual({ 'snake:daily:2026-12-04': 70, pong: 30 });
});

test.describe('on a Spanish-language device', () => {
  test.use({ locale: 'es-ES' });

  test('menus follow the device language, and Settings can switch it', async ({ page }) => {
    await page.goto('./#/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByRole('heading', { name: 'Todos los juegos' })).toBeVisible();

    await page.goto('./#/settings');
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
    await page.getByLabel('Idioma').selectOption('en');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  });

  test('translated games speak Spanish on the start screen and in play', async ({ page }) => {
    await page.goto('./#/play/quick-sums');
    await expect(page.getByText(/Sesenta segundos de cálculo mental/).first()).toBeVisible();
    await expect(page.getByText('Tablas', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Empezar', exact: true }).click();
    await expect(page.getByText('0 aciertos')).toBeVisible(); // the game's own status line
  });
});
