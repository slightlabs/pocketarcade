import { describe, expect, it } from 'vitest';
import { assign, build, create, follow, idle, LEVELS, nextDay, odds, starsFor, storm, type Plan } from './logic';
import { STRINGS } from './strings';

// One sound plan for each castle, found by trying many.
const PLANS: Plan[] = [
  { work: [4, 3, 4, 3], build: ['ladder', 'ladder', 'tower'], aim: 0, sure: 1.49 },
  { work: [4, 4, 1, 3], build: [], aim: 1, sure: 1.53 },
  { work: [3, 2, 3, 3], build: ['ladder', 'ram', 'ram'], aim: 0, sure: 1.29 },
  { work: [2, 4, 1, 3], build: ['ladder', 'ladder', 'ladder', 'sling', 'ladder', 'sling'], aim: 1, sure: 1.69 },
  { work: [2, 5, 3, 1], build: ['tower', 'ram', 'sling'], aim: 0, sure: 1.17 },
  { work: [3, 2, 3, 3], build: ['ladder', 'ram', 'ram'], aim: 0, sure: 1.29 },
  { work: [2, 5, 1, 4], build: ['sling', 'ladder', 'ram', 'ram', 'tower'], aim: 0, sure: 1.55 },
  { work: [2, 4, 3, 4], build: ['ram', 'ladder', 'ram', 'sling', 'ram', 'ladder', 'ram'], aim: 0, sure: 1.35 },
  { work: [2, 5, 1, 4], build: ['sling', 'ladder', 'ram', 'ram', 'tower'], aim: 0, sure: 1.55 },
  { work: [4, 5, 3, 5], build: ['ladder', 'ladder', 'tower', 'tower', 'sling', 'ram'], aim: 1, sure: 1.44 },
  { work: [5, 4, 0, 5], build: ['sling', 'ram', 'sling', 'sling', 'ram', 'ram', 'tower'], aim: 0, sure: 1.33 },
  { work: [4, 3, 4, 5], build: ['tower', 'ladder', 'tower'], aim: 0, sure: 1.12 },
];

describe('siegecraft', () => {
  it('names every castle', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('castle %i falls to a good plan, not to waiting or rushing', (n) => {
    let won = 0;
    let best = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = create(n - 1, seed);
      while (s.winner === null) follow(s, PLANS[n - 1]!);
      if (s.winner) {
        won++;
        best = Math.max(best, starsFor(s));
      }
      const wait = create(n - 1, seed);
      wait.work = { chop: 0, forage: 4, dig: 0, guard: 0 };
      while (wait.winner === null) nextDay(wait);
      expect(wait.winner).toBe(false);
      const rush = create(n - 1, seed);
      storm(rush);
      expect(rush.winner).not.toBe(true);
    }
    expect(won).toBeGreaterThanOrEqual(3);
    expect(best).toBeGreaterThanOrEqual(2);
  });
  it('shares out the men and never more than there are', () => {
    const s = create(0, 1);
    const free = idle(s);
    for (let k = 0; k < free; k++) expect(assign(s, 'chop', 1)).toBe(true);
    expect(assign(s, 'chop', 1)).toBe(false);
    expect(assign(s, 'dig', -1)).toBe(false);
    s.men = 45;
    nextDay(s);
    expect(idle(s)).toBeGreaterThanOrEqual(0);
  });
  it('builds one engine a day, and no towers or tunnels over a moat', () => {
    const s = create(0, 1);
    s.wood = 100;
    expect(build(s, 'ram')).toBe(true);
    expect(build(s, 'ladder')).toBe(false);
    const m = create(3, 1);
    m.wood = 100;
    expect(build(m, 'tower')).toBe(false);
    expect(assign(m, 'dig', 1)).toBe(false);
  });
  it('breaches and ladders make storming easier', () => {
    const s = create(4, 1);
    const before = odds(s);
    s.walls[0] = 0;
    const after = odds(s);
    expect(after[0]).toBeGreaterThan(before[0] * 2);
    expect(after[1]).toBeLessThan(before[1]);
  });
  it('starves the castle under a tight guard', () => {
    const s = create(1, 1);
    s.work = { chop: 0, forage: 4, dig: 0, guard: 4 };
    for (let k = 0; k < 14 && s.winner === null; k++) nextDay(s);
    expect(s.stores).toBeLessThanOrEqual(0);
    expect(s.garrison).toBeLessThan(40);
  });
});
