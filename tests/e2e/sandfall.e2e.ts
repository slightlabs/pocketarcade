import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('Sandfall: solve a level with the keyboard and keep the stars', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/sandfall');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.keyboard.press('Space'); // open level 1
  // From the cursor up into the sand, then down to the jar, digging all the way.
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(600);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowDown');
  await expect(page.getByText('Level 1 · ★3').first()).toBeVisible({ timeout: 15_000 });
  await page.keyboard.up('ArrowDown');
  await page.keyboard.up('Space');
  await page.reload();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Level 1 · ★3').first()).toBeVisible();
  check();
});
