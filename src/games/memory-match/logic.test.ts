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
