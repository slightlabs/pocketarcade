import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

/** The words and prices on the board, as last drawn. (Pixels won't do: browsers smooth the same text differently.) */
const board = (page: Page) =>
  page.evaluate(() => {
    const { drawn } = window as unknown as { drawn: string[] };
    return drawn.slice(drawn.lastIndexOf('Day 1 of 15'));
  });

test('Market Day: challenge a friend, who gets the same market and the score to beat', async ({ page }) => {
  const check = watchErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    const w = window as unknown as { copied?: string; drawn: string[] };
    w.drawn = [];
    const { fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      w.drawn.push(args[0]);
      return fillText.apply(this, args);
    };
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => void (w.copied = text) }, configurable: true });
  });
  const start = page.getByRole('button', { name: 'Start', exact: true });
  const play = async () => {
    await start.click();
    for (let day = 0; day < 15; day++) await page.keyboard.press('Space');
    await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible({ timeout: 10_000 });
  };

  await page.goto('./#/play/market-day');
  await page.getByText('Hard', { exact: true }).click();
  await expect(start).toBeVisible();
  const mine = await board(page);
  expect(mine.filter((x) => /^Buy \d+ · Sell \d+$/.test(x))).toHaveLength(4);
  await play();
  await page.getByRole('button', { name: 'Challenge a friend' }).click();
  await expect(page.getByText('Copied to clipboard!')).toBeVisible();
  const text = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  const code = /\/games\/market-day\/#challenge\/([\w-]+-hard)$/.exec(text)![1]!;

  // Someone else's device: nothing stored, only the link.
  await page.evaluate(() => localStorage.clear());
  await page.goto(`./games/market-day/#challenge/${code}`);
  await page.getByRole('link', { name: 'Take the challenge' }).click();
  await expect(page).toHaveURL(new RegExp(`#/challenge/market-day/${code}$`));
  await expect(page.getByText(/^Beat a friend’s score/)).toBeVisible();
  expect(await board(page)).toEqual(mine);
  await play();
  await expect(page.getByText('A tie!')).toBeVisible();
  // The same market again when replayed, a new one otherwise, and no best score from it.
  await page.getByRole('link', { name: 'New puzzles' }).click();
  await expect(page).toHaveURL(/#\/play\/market-day$/);
  await expect(start).toBeVisible();
  expect(await board(page)).not.toEqual(mine);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/market-day:hard/);
  check();
});

test('a damaged challenge link opens the game as usual', async ({ page }) => {
  await page.goto('./#/challenge/number-forge/not-a-code-at-all');
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
  await expect(page.getByText(/^Beat a friend’s score/)).toHaveCount(0);
});
