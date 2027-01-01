import readme from '../../README.md?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadLocale } from '../app/strings';
import { games as esText } from '../app/i18n/es.pack';
import { games as zhText } from '../app/i18n/zh.pack';
import { CATEGORIES, dailyKey, featuredGame, games, getGame, inCategory, localized, NEW_GAMES, PICKS, runKey, scoreKey, speedFor, variantFor, variantLabel } from './index';

describe('game registry', () => {
  beforeAll(() => loadLocale('es'));
  it('has unique, url-safe ids', () => {
    const ids = games.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(id).toMatch(/^[a-z0-9-]+$/));
  });

  it('looks up games by id', () => {
    expect(getGame('snake')?.title).toBe('Snake');
    expect(getGame('nope')).toBeUndefined();
  });

  it('features a game deterministically per day', () => {
    const d = new Date(2026, 0, 1);
    expect(featuredGame(d).id).toBe(featuredGame(new Date(2026, 0, 1, 23)).id);
  });

  it('has valid variants with a default among the choices', () => {
    for (const g of games) {
      if (!g.variants) continue;
      const ids = g.variants.choices.map((c) => c.id);
      expect(ids).toContain(g.variants.default);
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(getGame('prism')?.variants).toBeUndefined();
  });

  it('keeps old best scores on the default variant and separates the rest', () => {
    const snake = getGame('snake')!;
    expect(scoreKey(snake, 'normal')).toBe('snake');
    expect(scoreKey(snake, 'hard')).toBe('snake:hard');
    expect(scoreKey(getGame('2048')!, '4')).toBe('2048');
    expect(scoreKey(getGame('prism')!, '')).toBe('prism');
    expect(variantLabel(snake, 'normal')).toBe('');
    expect(variantLabel(snake, 'easy')).toBe('Easy');
  });

  it('keeps slow-mode scores apart, only for real-time games', () => {
    const snake = getGame('snake')!;
    expect(runKey(snake, 'normal', 1)).toBe('snake');
    expect(runKey(snake, 'normal', 0.75)).toBe('snake:slow75');
    expect(runKey(snake, 'hard', 0.5)).toBe('snake:hard:slow50');
    expect(speedFor(snake, 0.5)).toBe(0.5);
    expect(speedFor(getGame('chess')!, 0.5)).toBe(1);
    for (const g of games) expect(!!(g.realTime && g.daily), g.id).toBe(false);
  });

  it('falls back to the default for unknown saved choices', () => {
    const snake = getGame('snake')!;
    expect(variantFor(snake, {})).toBe('normal');
    expect(variantFor(snake, { snake: 'easy' })).toBe('easy');
    expect(variantFor(snake, { snake: 'bogus' })).toBe('normal');
    expect(variantFor(getGame('prism')!, { prism: 'easy' })).toBe('');
  });

  it('puts every game in a category and offers daily puzzles', () => {
    const ids = new Set(CATEGORIES.map((c) => c.id));
    expect(games.every((g) => ids.has(g.category))).toBe(true);
    for (const c of CATEGORIES) expect(games.some((g) => inCategory(g, c.id)), c.id).toBe(true);
    // Extra groups are real, and never repeat the main one.
    for (const g of games) for (const c of g.also ?? []) expect(ids.has(c) && c !== g.category, `${g.id}: ${c}`).toBe(true);
    for (const id of NEW_GAMES) expect(getGame(id), id).toBeDefined();
    expect(featuredGame().long).toBe(true);
    expect(games.filter((g) => g.daily).map((g) => g.id).sort()).toEqual(['anagram-rush', 'daily-five', 'drift-garden', 'letter-ladder', 'mahjong', 'market-day', 'mines', 'nonogram', 'number-forge', 'prism', 'sixfold', 'sudoku', 'unravel', 'waterworks', 'word-fit', 'word-search']);
    expect(dailyKey('sudoku', '2026-12-04')).toBe('sudoku:daily:2026-12-04');
  });

  it('starts newcomers with a daily puzzle and about ten varied games, as the README does', () => {
    const picks = PICKS.map((id) => getGame(id)!);
    expect(picks.every(Boolean)).toBe(true);
    expect(new Set(PICKS).size).toBe(PICKS.length);
    expect(PICKS.length).toBeGreaterThanOrEqual(8);
    expect(PICKS.length).toBeLessThanOrEqual(10);
    expect(picks[0]!.daily).toBe(true);
    expect(new Set(picks.map((g) => g.category)).size).toBeGreaterThanOrEqual(6);
    const start = readme.split('## Start here')[1]!.split('\n## ')[0]!;
    expect([...start.matchAll(/#\/play\/([a-z0-9-]+)/g)].map((m) => m[1])).toEqual(PICKS);
  });

  it('applies translations where given and keeps English elsewhere', () => {
    const sums = getGame('quick-sums')!;
    const es = localized(sums, 'es');
    expect(es.description).not.toBe(sums.description);
    expect(es.title).toBe(sums.title);
    expect(es.variants!.label).toBe('Práctica');
    expect(es.variants!.choices.find((c) => c.id === 'tables')!.label).toBe('Tablas');
    expect(es.variants!.default).toBe(sums.variants!.default);
    expect(localized(sums, 'en')).toBe(sums);
    const plain = { ...sums, id: 'not-translated' };
    expect(localized(plain, 'es')).toBe(plain); // no translation: unchanged
    const leap = localized(getGame('lumo-leap')!, 'es');
    expect(leap.input.pad?.action).toBe('Saltar');
    // Translations only name choices the game really has.
    for (const g of games) {
      for (const text of [esText, zhText]) for (const id of Object.keys(text[g.id]?.choices ?? {})) expect(g.variants?.choices.some((c) => c.id === id)).toBe(true);
    }
    // Every translation sits in the folder of a real game.
    for (const id of Object.keys({ ...esText, ...zhText })) expect(getGame(id), id).toBeDefined();
  });

  it.each([['Spanish', esText], ['Chinese', zhText]])('every game has %s start-screen text for each of its options', (_, texts) => {
    for (const g of games) {
      const text = texts[g.id];
      expect(text?.description, g.id).toBeTruthy();
      expect(text?.controls?.touch, g.id).toBeTruthy();
      expect(text?.scoreLabel, g.id).toBeTruthy();
      if (g.variants) for (const c of g.variants.choices) expect(text?.choices?.[c.id]?.hint ?? (c.hint ? undefined : ''), `${g.id}:${c.id}`).toBeDefined();
      if (g.input.pad?.action && g.input.pad.action !== 'Nitro') expect(text?.padAction, g.id).toBeTruthy();
      if (g.input.pad?.action2) expect(text?.padAction2, g.id).toBeTruthy();
    }
  });

  it('every game has its own Chinese title', () => {
    for (const g of games) expect(zhText[g.id]?.title, g.id).toMatch(/[\u4e00-\u9fff]|^\d+$/);
    expect(new Set(games.map((g) => zhText[g.id]!.title)).size).toBe(games.length);
  });
});
