import { describe, expect, it } from 'vitest';
import { games, getGame, inCategory } from './index';
import { likeness, moreLike, surprise } from './suggest';

describe('surprise me', () => {
  it('can pick any game, and never a recent one while others are left', () => {
    expect(surprise(games, [], () => 0)).toBe(games[0]);
    expect(surprise(games, [], () => 0.999999)).toBe(games.at(-1));
    const recent = games.slice(0, 12).map((g) => g.id);
    expect(surprise(games, recent, () => 0)).toBe(games[12]);
    const all = games.map((g) => g.id);
    expect(surprise(games, all, () => 0)).toBe(games[0]);
  });
});

describe('more like this', () => {
  it('suggests three other games from a shared group, for every game', () => {
    for (const g of games) {
      const list = moreLike(games, g, []);
      expect(new Set(list.map((x) => x.id)).size, g.id).toBe(3);
      expect(list, g.id).not.toContain(g);
      for (const x of list) expect([g.category, ...(g.also ?? [])].some((c) => inCategory(x, c)), `${g.id}: ${x.id}`).toBe(true);
    }
  });

  it('keeps children on games for children', () => {
    for (const g of games.filter((x) => x.category === 'maths')) {
      for (const x of moreLike(games, g, [])) expect(inCategory(x, 'maths') || inCategory(x, 'kids'), `${g.id}: ${x.id}`).toBe(true);
    }
  });

  it('puts the closest first and recently played ones last', () => {
    const snake = getGame('snake')!;
    const list = moreLike(games, snake, []);
    const scores = list.map((g) => likeness(snake, g));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    const next = moreLike(games, snake, list.map((g) => g.id));
    expect(next).toHaveLength(3);
    for (const g of list) expect(next).not.toContain(g);
    expect(moreLike(games, snake, games.map((g) => g.id))).toHaveLength(3);
  });
});
