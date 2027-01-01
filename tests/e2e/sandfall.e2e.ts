import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('Sandfall: solve a level with the keyboard and keep the stars', async ({ page }) => {
  const check = watchErrors(page);
  const opened = Date.parse('2026-12-04T10:00:00');
  await page.clock.install({ time: opened });
  await page.goto('./#/play/sandfall');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.keyboard.press('Space'); // open level 1
  // From here the test moves time itself. In real time a busy computer holds ↑ too long, and the
  // cursor digs past the sand: too much dirt for three stars.
  await page.clock.pauseAt(opened + 120_000);
  // From the cursor up into the sand, then down to the jar, digging all the way.
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowUp');
  await page.clock.runFor(600);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowDown');
  await page.clock.runFor(8_000);
  await expect(page.getByText('Level 1 · ★3').first()).toBeVisible();
  await page.keyboard.up('ArrowDown');
  await page.keyboard.up('Space');
  await page.clock.resume();
  await page.reload();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Level 1 · ★3').first()).toBeVisible();
  check();
});
