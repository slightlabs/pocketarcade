import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { unpack } from '../daily-five/logic';
import { SEEDS, THREE } from '../shared/words-anagram';
import { COMMON, EXTRA } from '../shared/words-en4';
import { ANSWERS, EXTRA as EXTRA5 } from '../shared/words-en5';
import {
  TIME,
  TIME_BONUS,
  allWords,
  canSpell,
  finishRound,
  isWord,
  makeDictionary,
  pick,
  pickLetter,
  seedOrder,
  startRound,
  submit,
  tick,
  unpick,
  word,
  type RushState,
} from './logic';

const seeds = unpack(SEEDS, 6);
const dict = makeDictionary(unpack(THREE, 3), [...unpack(COMMON, 4), ...unpack(EXTRA, 4)], [...unpack(ANSWERS), ...unpack(EXTRA5)], seeds);

const round = (seed = 'PLANET'): RushState => startRound(dict, seed, createRng(2), null, 'normal');
const spell = (s: RushState, w: string) => {
  s.picked = [];
  for (const c of w) pickLetter(s, c);
  return submit(s, dict);
};

describe('anagram rush', () => {
  it('spells only with the letters dealt', () => {
    expect(canSpell('PLANE', 'PLANET')).toBe(true);
    expect(canSpell('APPLE', 'PLANET')).toBe(false);
    expect(canSpell('TEEN', 'PLANET')).toBe(false);
  });

  it('knows words, seeds and plurals', () => {
    expect(isWord(dict, 'PLANET')).toBe(true);
    expect(isWord(dict, 'PLANE')).toBe(true);
    expect(isWord(dict, 'PLANES')).toBe(true); // plural of a five-letter word
    expect(isWord(dict, 'XQZT')).toBe(false);
    expect(isWord(dict, 'GLASS')).toBe(true);
  });

  it('every seed makes plenty of words, including itself', () => {
    expect(seeds.length).toBeGreaterThan(100);
    for (const seed of seeds) {
      const words = allWords(dict, seed);
      expect(words).toContain(seed);
      expect(words.length).toBeGreaterThanOrEqual(15);
      expect(words.every((w) => canSpell(w, seed) && isWord(dict, w))).toBe(true);
    }
  });

  it('builds a word from tiles and takes letters back', () => {
    const s = round();
    expect(pickLetter(s, 'P')).toBe(true);
    expect(pickLetter(s, 'P')).toBe(false); // only one P
    pickLetter(s, 'E');
    pickLetter(s, 'T');
    expect(word(s)).toBe('PET');
    unpick(s);
    expect(word(s)).toBe('PE');
    expect(pick(s, s.picked[0]!)).toBe(false);
  });

  it('scores words once and refuses short or unknown ones', () => {
    const s = round();
    expect(spell(s, 'PET')).toMatchObject({ ok: true, points: 60 });
    expect(spell(s, 'PET')).toEqual({ ok: false, reason: 'again' });
    expect(spell(s, 'PE')).toEqual({ ok: false, reason: 'short' });
    expect(spell(s, 'TPLN')).toEqual({ ok: false, reason: 'unknown' });
    expect(spell(s, 'PLANE')).toMatchObject({ ok: true, points: 200, unlocked: false });
    expect(s.score).toBe(260);
    expect(s.found).toEqual(['PET', 'PLANE']);
  });

  it('a six-letter word unlocks the next round, and finishing early banks the time', () => {
    const s = round();
    expect(spell(s, 'PLANET')).toMatchObject({ ok: true, points: 400, unlocked: true });
    tick(s, 20);
    const bonus = finishRound(s);
    expect(bonus).toBe((TIME.normal - 20) * TIME_BONUS);
    const next = startRound(dict, 'GARDEN', createRng(3), s, 'normal');
    expect(next.round).toBe(2);
    expect(next.score).toBe(400 + bonus);
    expect(next.found).toEqual([]);
  });

  it('the run ends when time runs out without a six-letter word', () => {
    const s = round();
    expect(tick(s, TIME.normal - 1)).toBeNull();
    expect(tick(s, 2)).toBe('over');
    expect(s.over).toBe(true);
    expect(spell(s, 'PET')).toEqual({ ok: false, reason: 'over' });

    const t = round();
    spell(t, 'PLANET');
    expect(tick(t, TIME.normal)).toBe('next');
  });

  it('deals shuffled letters and a fixed seed order for the daily', () => {
    for (let k = 0; k < 20; k++) expect(round('PLANET').tiles.join('')).not.toBe('PLANET');
    expect(seedOrder(seeds, createRng(9))).toEqual(seedOrder(seeds, createRng(9)));
    expect(TIME.easy).toBeGreaterThan(TIME.hard);
  });
});
