import { expect, test } from '@playwright/test';
import { GAME_IDS } from './helpers';

test('after one visit, the app and every game work offline', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'Service worker behaviour is the same on both; run it once.');
  test.skip(!!process.env.BASE_URL && !process.env.BASE_URL.startsWith('http://localhost'), 'Offline check runs on the local build.');
  await page.goto('./#/');
  // Wait for the service worker to install (precaching everything) and take control.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  // The worker answers app addresses with the app, but must leave the static pages alone.
  await page.goto('./games/snake/');
  await expect(page.getByRole('heading', { level: 1, name: 'Snake' })).toBeVisible();
  await page.goto('./#/');
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  for (const id of GAME_IDS) {
    await page.goto(`./#/play/${id}`);
    await expect(page.getByRole('button', { name: 'Start', exact: true }), `${id} offline`).toBeVisible();
  }
  await context.setOffline(false);
});
