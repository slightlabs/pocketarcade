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
