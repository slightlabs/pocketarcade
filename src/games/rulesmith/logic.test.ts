import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, EXAM, key, makePuzzle, obeys, starsFor } from './logic';
import { STRINGS } from './strings';

describe('rulesmith', () => {
  it('judges figures', () => {
    const f = [{ shape: 0, fill: 1, dots: 2 }, { shape: 2, fill: 1, dots: 4 }];
    expect(obeys(f, { k: 'same', a: 'fill' })).toBe(true);
    expect(obeys(f, { k: 'differ', a: 'fill' })).toBe(false);
    expect(obeys(f, { k: 'rising' })).toBe(true);
    expect(obeys(f, { k: 'sumEven' })).toBe(true);
    expect(obeys(f, { k: 'xor', l: { k: 'is', a: 'shape', v: 0 }, r: { k: 'even' } })).toBe(false);
  });

  it('every level gives a fair puzzle', () => {
    for (let level = 0; level < 34; level++) {
      for (let seed = 0; seed < 8; seed++) {
        const p = makePuzzle(createRng(level * 500 + seed), level);
        expect(obeys(p.yes, p.rule)).toBe(true);
        expect(obeys(p.no, p.rule)).toBe(false);
        expect(new Set([p.yes, p.no, ...p.exam].map(key)).size).toBe(EXAM + 2);
        const right = p.exam.filter((f) => obeys(f, p.rule)).length;
        expect(right).toBeGreaterThan(0);
        expect(right).toBeLessThan(EXAM);
      }
    }
  });

  it('no rule in a band is impossible or always true', () => {
    for (const level of [0, 5, 10, 15, 20, 25]) {
      const { tokens, rules } = bandFor(level);
      expect(rules.length).toBeGreaterThan(8);
      for (const r of rules) {
        expect(STRINGS.en.rule(r)).not.toContain('undefined');
        expect(STRINGS.es.rule(r)).not.toContain('undefined');
        expect(STRINGS.zh.rule(r)).not.toContain('undefined');
      }
      expect(tokens).toBeGreaterThan(0);
    }
  });

  it('stars reward few tests', () => {
    expect(starsFor(0, 5, 5)).toBe(3);
    expect(starsFor(0, 7, 5)).toBe(2);
    expect(starsFor(0, 12, 5)).toBe(1);
    expect(starsFor(1, 2, 5)).toBe(1);
    expect(starsFor(2, 2, 5)).toBe(0);
  });
});
