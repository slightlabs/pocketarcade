import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, count, holds, makePuzzle, orders } from './logic';
import { STRINGS } from './strings';

describe('alibi', () => {
  it('lists every order once', () => {
    expect(new Set(orders(4).map(String)).size).toBe(24);
  });

  it('every case has one true story, and needs every clue', () => {
    for (let level = 0; level < 31; level++) {
      const b = bandFor(level);
      const p = makePuzzle(createRng(level * 13 + 5), level);
      expect(p.clues.every((q) => holds(q, p.seat)), `level ${level}`).toBe(true);
      expect(count(p.n, b.cats, p.clues)).toBe(1);
      for (const q of p.clues) expect(count(p.n, b.cats, p.clues.filter((k) => k !== q))).toBeGreaterThan(1);
      expect(p.seat[p.crime.c]![p.crime.v]).toBe(p.thief);
      expect(p.clues.length).toBeLessThan(13);
    }
  }, 30_000);

  it('says clues in both languages', () => {
    const q = { t: 'or', a: { c: 3, v: 0 }, b: { c: 1, v: 0 }, c: { c: 1, v: 1 } } as const;
    expect(STRINGS.en.say(q)).toBe('Whoever had the key 🔑 was in the library 📚 or the kitchen 🍳.');
    expect(STRINGS.es.say(q)).toBe('Quien llevaba la llave 🔑 estuvo en la biblioteca 📚 o en la cocina 🍳.');
  });
});
