import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BASE, LAYOUT, SHAPES, deal, finished, hide, newState, pick, points } from './logic';

describe('memory match', () => {
  it('deals each shape exactly twice', () => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const { cols, rows } = LAYOUT[level];
      const deck = deal((cols * rows) / 2, createRng(3));
      expect(deck).toHaveLength(cols * rows);
      const counts = new Map<number, number>();
      deck.forEach((d) => counts.set(d, (counts.get(d) ?? 0) + 1));
      expect([...counts.values()].every((c) => c === 2)).toBe(true);
      expect(Math.max(...deck)).toBeLessThan(SHAPES.length);
    }
  });

  it('matches pairs and hides misses', () => {
    const s = newState([0, 1, 0, 1]);
    expect(pick(s, 0)).toBe('flip');
    expect(pick(s, 0)).toBeNull();
    expect(pick(s, 1)).toBe('miss');
    expect(pick(s, 2)).toBeNull();
    hide(s);
    expect(s.open).toEqual([]);
    expect(pick(s, 0)).toBe('flip');
    expect(pick(s, 2)).toBe('match');
    expect(pick(s, 2)).toBeNull();
    pick(s, 1);
    expect(pick(s, 3)).toBe('match');
    expect(finished(s)).toBe(true);
    expect(s.turns).toBe(3);
  });

  it('scores fewer turns higher', () => {
    expect(points('normal', 8, 12)).toBe(BASE.normal * 2);
    expect(points('normal', 8, 24)).toBe(BASE.normal * 1.5);
    expect(points('easy', 6, 4)).toBe(BASE.easy * 2);
  });
});

describe('sticker trail', () => {
  it('every level deals its pairs into its grid, with twins where promised', async () => {
    const { TRAIL, dealTrail, isTwin, shapeOf } = await import('./logic');
    TRAIL.forEach((t, i) => {
      const deck = dealTrail(t, createRng(i + 1));
      expect(deck.length, `level ${i + 1}`).toBe(t.pairs * 2);
      expect(t.cols * t.rows).toBeGreaterThanOrEqual(deck.length);
      const counts = new Map<number, number>();
      deck.forEach((d) => counts.set(d, (counts.get(d) ?? 0) + 1));
      expect([...counts.values()].every((n) => n === 2)).toBe(true);
      const twinShapes = deck.filter(isTwin).map(shapeOf);
      if (t.twins) expect(twinShapes.length).toBeGreaterThan(0);
      else expect(twinShapes).toHaveLength(0);
      // A twin's shape also appears in its first colour, so the two look alike.
      for (const sh of twinShapes) expect(deck).toContain(sh);
    });
  });

  it('a twin does not match the same shape in the other colour', async () => {
    const s = newState([3, 13, 3, 13]);
    expect(pick(s, 0)).toBe('flip');
    expect(pick(s, 1)).toBe('miss');
  });

  it('swaps two face-down cards after a miss, never matched or open ones', async () => {
    const { swapTwo } = await import('./logic');
    const s = newState([0, 1, 2, 0, 1, 2]);
    s.matched[0] = s.matched[3] = true;
    s.open = [1];
    const before = [...s.deck];
    const sw = swapTwo(s, createRng(5))!;
    expect(sw).not.toBeNull();
    for (const i of sw) expect([0, 3, 1]).not.toContain(i);
    expect([...s.deck].sort()).toEqual([...before].sort());
  });

  it('stars follow turns against par', async () => {
    const { trailStars, trailPar } = await import('./logic');
    expect(trailStars(6, trailPar(6))).toBe(3);
    expect(trailStars(6, trailPar(6) + 3)).toBe(2);
    expect(trailStars(6, 30)).toBe(1);
  });
});
