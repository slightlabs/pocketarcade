import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('Unravel: type the words of the first level, and keep the stars', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/unravel');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.keyboard.press('Space'); // open level 1
  for (const word of ['WAVE', 'SURF', 'GULL', 'DUNE']) {
    await page.keyboard.type(word);
    await page.keyboard.press('Enter');
  }
  await expect(page.getByText('Level 1 · ★3').first()).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Level 1 · ★3').first()).toBeVisible();
  check();
});
