import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  ['home', './#/'],
  ['calendar', './#/daily'],
  ['settings', './#/settings'],
  ['about', './#/about'],
  ['licences', './#/licences'],
  ['feedback', './#/feedback/snake'],
  ['static game page', './games/snake/'],
  ['static collection page', './es/collections/maths-games-for-kids/'],
  ['static index page', './games/'],
  ['game start screen', './#/play/sudoku'],
  ['daily puzzle', './#/daily/mahjong'],
] as const;

for (const [name, path] of PAGES) {
  test(`${name} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    const report = bad.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join('\n  ')}`);
    expect(bad, report.join('\n')).toEqual([]);
  });
}
