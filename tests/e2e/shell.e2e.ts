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
