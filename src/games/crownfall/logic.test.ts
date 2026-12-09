import { describe, expect, it } from 'vitest';
import { aiStep, capitalOf, COLS, createIsle, defense, endTurn, factionsFor, idx, income, moveUnit, nbrs, owned, recruit, ROWS, targets, tower, UNIT_COST, UPKEEP, type Isle } from './logic';

// A blank all-land board with two capitals far apart.
const board = (): Isle => {
  const g = createIsle(1, 'normal', 0);
  for (const h of g.hexes) Object.assign(h, { land: true, owner: -1, unit: 0, moved: false, build: 'none' });
  const a = idx(1, 1);
  const b = idx(7, 11);
  for (const [cap, f] of [
    [a, 0],
    [b, 1],
  ] as const) {
    Object.assign(g.hexes[cap]!, { owner: f, build: 'capital' });
    for (const j of nbrs(cap)) g.hexes[j]!.owner = f;
  }
  g.gold = [100, 100];
  g.alive = [true, true];
  g.turn = 0;
  return g;
};

describe('Crownfall', () => {
  it('generates an island with one capital per house and starting land', () => {
    for (const lv of [0, 3, 7]) {
      const g = createIsle(9, 'normal', lv);
      expect(g.n).toBe(factionsFor(lv));
      for (let f = 0; f < g.n; f++) {
        expect(capitalOf(g, f)).toBeGreaterThanOrEqual(0);
        expect(owned(g, f)).toBeGreaterThanOrEqual(5);
      }
      expect(g.hexes).toHaveLength(COLS * ROWS);
    }
  });

  it('every hex has up to six neighbours, symmetrically', () => {
    for (let i = 0; i < COLS * ROWS; i++) {
      expect(nbrs(i).length).toBeLessThanOrEqual(6);
      for (const j of nbrs(i)) expect(nbrs(j)).toContain(i);
    }
  });

  it('recruiting costs gold; training raises rank', () => {
    const g = board();
    const t = nbrs(idx(1, 1))[0]!;
    expect(recruit(g, t)).toHaveLength(1);
    expect(g.hexes[t]!.unit).toBe(1);
    expect(g.gold[0]).toBe(100 - UNIT_COST);
    recruit(g, t);
    expect(g.hexes[t]!.unit).toBe(2);
    expect(recruit(g, idx(5, 5))).toHaveLength(0);
  });

  it('defence comes from the tile and its same-owner neighbours', () => {
    const g = board();
    const cap = idx(1, 1);
    const n = nbrs(cap)[0]!;
    expect(defense(g, n)).toBe(1);
    g.turn = 0;
    tower(g, nbrs(n).find((j) => g.hexes[j]!.owner === 0 && g.hexes[j]!.build === 'none')!);
    expect(defense(g, n)).toBe(2);
    expect(defense(g, idx(5, 5))).toBe(0);
  });

  it('a unit captures weaker land but not stronger defences', () => {
    const g = board();
    const from = nbrs(idx(1, 1)).find((j) => nbrs(j).some((k) => g.hexes[k]!.owner < 0))!;
    recruit(g, from);
    const neutral = targets(g, from).find((t) => t.kind === 'attack')!;
    expect(neutral).toBeTruthy();
    moveUnit(g, from, neutral.to);
    expect(g.hexes[neutral.to]!.owner).toBe(0);
    expect(g.hexes[neutral.to]!.moved).toBe(true);
    // A militia cannot break a capital's ring (defence 1).
    const h = board();
    const near = nbrs(idx(7, 11)).find((j) => nbrs(j).some((k) => h.hexes[k]!.owner < 0))!;
    const stand = nbrs(near).find((j) => h.hexes[j]!.owner < 0)!;
    h.hexes[stand]!.owner = 0;
    h.hexes[stand]!.unit = 1;
    expect(targets(h, stand).some((t) => t.to === near)).toBe(false);
    h.hexes[stand]!.unit = 2;
    expect(targets(h, stand).some((t) => t.to === near)).toBe(true);
  });

  it('units merge into stronger ranks', () => {
    const g = board();
    const [a, b] = nbrs(idx(1, 1));
    recruit(g, a!);
    recruit(g, b!);
    moveUnit(g, a!, b!);
    expect(g.hexes[b!]!.unit).toBe(2);
    expect(g.hexes[a!]!.unit).toBe(0);
  });

  it('taking a capital destroys that house and can win the isle', () => {
    const g = board();
    const cap = idx(7, 11);
    const stand = nbrs(cap)[0]!;
    g.hexes[stand]!.owner = 0;
    g.hexes[stand]!.unit = 3;
    const ev = moveUnit(g, stand, cap);
    expect(ev.some((e) => e.t === 'fall')).toBe(true);
    expect(g.alive[1]).toBe(false);
    expect(g.phase).toBe('won');
    expect(owned(g, 1)).toBe(0);
  });

  it('turns pay income minus upkeep; unpaid soldiers desert', () => {
    const g = board();
    g.turn = 1;
    g.gold = [0, 0];
    const t = nbrs(idx(1, 1))[0]!;
    g.hexes[t]!.unit = 4;
    const inc = income(g, 0);
    expect(inc).toBe(owned(g, 0) - UPKEEP[4]!);
    const ev = endTurn(g);
    expect(g.turn).toBe(0);
    expect(ev.some((e) => e.t === 'starve')).toBe(true);
    expect(g.hexes[t]!.unit).toBe(0);
    expect(g.gold[0]).toBeGreaterThanOrEqual(0);
  });

  it('the AI takes actions on its turn and then stops', () => {
    const g = createIsle(4, 'normal', 2);
    endTurn(g);
    expect(g.turn).toBe(1);
    let n = 0;
    while (aiStep(g) && n < 300) n++;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(300);
    g.turn = 0;
    expect(aiStep(g)).toBeNull();
  });

  it('harder settings give rivals more income', () => {
    const e = createIsle(2, 'easy', 1);
    const h = createIsle(2, 'hard', 1);
    expect(income(h, 1)).toBeGreaterThan(income(e, 1));
    expect(e.gold[0]).toBeGreaterThan(h.gold[0]!);
  });
});
