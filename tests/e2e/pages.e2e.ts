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

test('search finds games by name, description or category, and the length filter narrows', async ({ page }) => {
  await page.goto('./#/');
  const all = page.getByRole('region', { name: 'All games' });
  await all.getByRole('searchbox', { name: 'Search games' }).fill('fishing');
  await expect(all.locator('.game-card')).toHaveCount(1);
  await expect(all.getByRole('link', { name: 'Tidecraft' })).toBeVisible();
  await all.getByRole('searchbox', { name: 'Search games' }).fill('zzzz');
  await expect(all.getByText('No games match that search.')).toBeVisible();
  await all.getByRole('searchbox', { name: 'Search games' }).fill('');
  // Runeward is a card game and an adventure, so it shows under both.
  await all.getByRole('radio', { name: 'Cards & tiles' }).check();
  await expect(all.getByRole('link', { name: 'Runeward' })).toBeVisible();
  await all.getByRole('radio', { name: 'Adventure & RPG' }).check();
  await expect(all.getByRole('link', { name: 'Runeward' })).toBeVisible();
  const any = await all.locator('.game-card').count();
  await all.getByRole('radio', { name: 'Quick rounds' }).check();
  expect(await all.locator('.game-card').count()).toBeLessThan(any);
});

test('unknown games show a friendly message', async ({ page }) => {
  await page.goto('./#/play/not-a-game');
  await expect(page.getByText('Game not found.')).toBeVisible();
});

test('settings can forget one game\'s best scores and progress', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(
      'pocketarcade:v1:scores',
      JSON.stringify({ snake: 50, 'snake:hard': 20, 'snake:daily:2026-12-04': 70, pong: 30 }),
    );
    const run = { day: '2026-12-04', score: 10, stats: {} };
    localStorage.setItem('pocketarcade:v1:progress', JSON.stringify({ snake: [run], 'snake:hard': [run], pong: [run] }));
  });
  await page.goto('./#/settings');
  const list = page.locator('.score-list');
  await expect(list.getByText('Normal: 50 · Hard: 20')).toBeVisible();
  await page.getByRole('button', { name: 'Forget best score and progress for Snake…' }).click();
  await page.getByRole('button', { name: 'Yes, forget' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Forgot your best scores and progress for Snake.' })).toBeVisible();
  await expect(list.getByText('Snake')).toHaveCount(0);
  await expect(list.getByText('Paddle Tour')).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('pocketarcade:v1:scores') ?? '{}'));
  expect(stored).toEqual({ 'snake:daily:2026-12-04': 70, 'paddle-tour': 30 });
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('pocketarcade:v1:progress') ?? '{}'));
  expect(Object.keys(progress)).toEqual(['paddle-tour']);
});

test('the licences page shows the notices of everything we ship', async ({ page }) => {
  await page.goto('./#/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Licences' }).click();
  await expect(page.getByRole('heading', { name: 'Licences', level: 1 })).toBeVisible();
  for (const owner of ['Meta Platforms', 'Google LLC', 'Anthony Fu', 'VoidZero', 'Kevin Atkinson', 'Princeton University', 'J Ross Beresford'])
    await expect(page.locator('pre', { hasText: owner }).first()).toBeVisible();
});

test('Brain & maths games keep a progress history', async ({ page }) => {
  const checkErrors = watchErrors(page);
  await page.goto('./#/play/pattern-sense');
  const gameOver = page.getByRole('heading', { name: 'Game over' });
  for (let run = 1; run <= 2; run++) {
    await page.getByRole('button', { name: run === 1 ? 'Start' : 'Play again', exact: true }).click();
    // Answer 1 and move on until three wrong answers end the run.
    for (let k = 0; k < 60 && !(await gameOver.isVisible()); k++) {
      await page.keyboard.press('1');
      await page.keyboard.press('Space');
    }
    await expect(gameOver).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your progress' })).toBeVisible();
  }
  // The second run has something to compare with: a chart of both scores.
  await expect(page.getByRole('img', { name: /Scores over your last 2 games/ })).toBeVisible();
  await expect(page.getByText(/^Level reached: \d+/)).toBeVisible();
  checkErrors();
});

test('switching to Spanish loads it on demand, game cards included', async ({ page }) => {
  await page.goto('./#/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  await page.goto('./#/');
  await expect(page.getByRole('heading', { name: 'Todos los juegos' })).toBeVisible();
  await expect(page.getByText('Ajedrez', { exact: true }).first()).toBeVisible();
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

test.describe('on a Chinese-language device', () => {
  test.use({ locale: 'zh-CN' });

  test('menus, start screens and games are in Simplified Chinese', async ({ page }) => {
    const check = watchErrors(page);
    await page.goto('./#/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    await expect(page.getByText('国际象棋', { exact: true }).first()).toBeVisible();
    await page.goto('./#/play/quick-sums');
    await expect(page.getByRole('dialog').getByRole('heading', { name: '速算' })).toBeVisible();
    await page.getByRole('button', { name: '开始', exact: true }).click();
    await expect(page.getByText('答对 0')).toBeVisible(); // the game's own status line
    await page.goto('./#/settings');
    await page.getByLabel('语言').selectOption('en');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    check();
  });
});

test('a paused game links to feedback about that game', async ({ page, context }) => {
  const check = watchErrors(page);
  await page.goto('./#/play/snake');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.keyboard.press('p');
  const opened = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Report a problem or idea' }).click();
  const feedback = await opened;
  // The game is still there, paused.
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();

  const bug = feedback.getByRole('region', { name: 'Report a bug' }).getByRole('link', { name: /GitHub/ });
  const query = async () => new URL((await bug.getAttribute('href'))!).searchParams;
  expect((await query()).get('template')).toBe('bug_report.yml');
  expect((await query()).get('game')).toBe('Snake');
  expect((await query()).get('version')).toMatch(/^\d+\.\d+\.\d+$/);
  expect((await query()).get('device')).toMatch(/Chrome \d+/);

  await feedback.getByRole('combobox').selectOption({ label: 'Not about one game' });
  expect((await query()).has('game')).toBe(false);

  await context.setOffline(true);
  await expect(feedback.getByText(/You are offline/)).toBeVisible();
  check();
});

test('static game pages lead into the game', async ({ page }) => {
  const check = watchErrors(page);
  await page.goto('./games/');
  await page.getByRole('link', { name: 'Snake', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Snake' })).toBeVisible();
  expect(await page.getByRole('img', { name: 'Screenshot of Snake' }).evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('link', { name: '简体中文' }).click();
  await expect(page.getByRole('heading', { name: '贪吃蛇怎么玩' })).toBeVisible();
  await page.getByRole('link', { name: 'Español' }).click();
  await expect(page.getByRole('heading', { name: 'Cómo se juega a Snake' })).toBeVisible();
  await page.getByRole('link', { name: 'Jugar ahora' }).click();
  await expect(page.locator('.overlay').getByRole('heading', { name: 'Snake' })).toBeVisible();
  check();
});

test('a shared daily puzzle opens that day', async ({ page }) => {
  await page.goto('./games/sudoku/#daily/2026-12-04');
  await page.getByRole('link', { name: 'Play the daily puzzle' }).click();
  await expect(page).toHaveURL(/#\/daily\/sudoku\/2026-12-04$/);
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
});
