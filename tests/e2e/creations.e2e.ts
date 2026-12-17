import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

/** Tap the canvas at logical coordinates of a 360×640 game. */
async function tapAt(page: Page, x: number, y: number) {
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
}

/** Make sharing copy a link we can read, whatever the device supports. */
async function catchShares(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    const w = window as unknown as { copied?: string };
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => void (w.copied = text) }, configurable: true });
  });
}
const copiedLink = async (page: Page) => {
  await expect.poll(() => page.evaluate(() => (window as unknown as { copied?: string }).copied)).toBeTruthy();
  const text = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  return text.split('\n').at(-1)!;
};

test('Beetle Code: build a level, solve it, share it and open the link', async ({ page }) => {
  const check = watchErrors(page);
  await catchShares(page);
  await page.goto('./#/play/beetle-code');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await tapAt(page, 180, 605); // Build a level
  await tapAt(page, 180, 522); // Test it
  // Until every leaf is eaten: step forward.
  await page.keyboard.press('5');
  await page.keyboard.press('1');
  await tapAt(page, 309, 611); // Run
  await page.waitForTimeout(2600);
  await tapAt(page, 180, 398); // Share
  const link = await copiedLink(page);
  expect(link).toMatch(/\/games\/beetle-code\/#share\/1[\w-]+$/);

  // The link opens the game's page, whose button opens that level.
  await page.goto(`./games/beetle-code/#share/${link.split('#share/')[1]!}`);
  await page.getByRole('link', { name: 'Open what was shared with you' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('A level made for you')).toBeVisible();
  check();
});

test('Chimewright: solve a tune, then share one from the studio and open it', async ({ page }) => {
  const check = watchErrors(page);
  await catchShares(page);
  await page.goto('./#/play/chimewright');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const keys = async (list: string) => {
    for (const k of list.split(' ')) await page.keyboard.press(k === '.' ? 'Space' : k.length > 1 ? `Arrow${k}` : k);
  };
  await keys('. Right . Down Down Down Down . Left . Down Down Down Down . e');
  await expect(page.getByText('Tune 1 · ★3').first()).toBeVisible({ timeout: 10_000 });

  await page.reload();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Tune 1 · ★3').first()).toBeVisible();
  await tapAt(page, 180, 592); // Studio
  await expect(page.getByText('Studio', { exact: true }).first()).toBeVisible();
  await tapAt(page, 180, 618); // Share
  const link = await copiedLink(page);
  expect(link).toMatch(/\/games\/chimewright\/#share\/1[\w-]+$/);
  await page.goto(`./games/chimewright/#share/${link.split('#share/')[1]!}`);
  await page.getByRole('link', { name: 'Open what was shared with you' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('A tune made for you').first()).toBeVisible();
  check();
});

test('a broken creation link still opens the game', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/beetle-code/nonsense');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Level 1 ·').first()).toBeVisible();
  check();
});
