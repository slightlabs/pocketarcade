import { describe, expect, it } from 'vitest';
import { games, getGame } from '../registry';
import { canChallenge, decodeChallenge, encodeChallenge, newSeed } from './challenge';

const forge = getGame('number-forge')!;

describe('challenge links', () => {
  it('carry the seed, level and score, for every game that offers them', () => {
    const list = games.filter((g) => g.challenge);
    expect(list.map((g) => g.id).sort()).toEqual(['anagram-rush', 'letter-ladder', 'market-day', 'number-forge', 'quick-sums']);
    for (const g of list) {
      for (const variant of g.variants?.choices.map((c) => c.id) ?? ['']) {
        for (const seed of [0, 1, 0xffffffff, newSeed()]) {
          const c = { seed, variant, score: 420 };
          const code = encodeChallenge(c);
          expect(code).toMatch(/^[\w-]+$/);
          expect(decodeChallenge(code, g)).toEqual(c);
        }
      }
    }
  });
  it('are refused when damaged, impossible or for another game', () => {
    for (const bad of ['', 'x', '1-', '-5-easy', '1-5', '1-0-easy', '1-5-nope', '1-5-easy-1', 'zzzzzzz-5-easy', '1-zzzzzz-easy', '1-5-<b>', '1.5-5-easy']) {
      expect(decodeChallenge(bad, forge), bad).toBeNull();
    }
    expect(decodeChallenge('1-5-easy', getGame('snake')!)).toBeNull();
  });
  it('need a score to beat', () => {
    expect([0, -1, 1.5, NaN, 2e9].some(canChallenge)).toBe(false);
    expect(canChallenge(1)).toBe(true);
  });
});
