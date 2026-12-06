import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { unpack } from '../daily-five/logic';
import { COMMON, EXTRA } from '../shared/words-en4';
import {
  PARS,
  backTo,
  changedAt,
  createLadderState,
  distances,
  hintWord,
  ladder,
  ladderPoints,
  makeLadder,
  nextLadder,
  oneApart,
  submitWord,
  typeLetter,
  takeHint,
  type LadderState,
} from './logic';

const common = unpack(COMMON, 4);
const commonSet = new Set(common);
const all = new Set([...common, ...unpack(EXTRA, 4)]);
const isWord = (w: string) => all.has(w);

/** A state with one hand-made ladder. */
const fixed = (start: string, target: string, par: number): LadderState => {
  const s = createLadderState(common, createRng(1), 'easy');
  s.ladders = [{ start, target, par }];
  s.chain = [start];
  return s;
};
const enter = (s: LadderState, w: string) => {
  for (const c of w) typeLetter(s, c);
  return submitWord(s, isWord);
};

describe('letter ladder', () => {
  it('checks words are one letter apart', () => {
    expect(oneApart('COLD', 'CORD')).toBe(true);
    expect(oneApart('COLD', 'COLD')).toBe(false);
    expect(oneApart('COLD', 'WARM')).toBe(false);
    expect(changedAt('COLD', 'CORD')).toBe(2);
  });

  it('builds ladders whose par is the shortest path through everyday words', () => {
    const rng = createRng(7);
    for (const par of [2, 3, 4, 5, 6]) {
      const l = makeLadder(common, rng, par);
      expect(commonSet.has(l.start) && commonSet.has(l.target)).toBe(true);
      expect(distances(l.start, commonSet).get(l.target)).toBe(par);
    }
  });

  it('makes five different ladders per run at each difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = createLadderState(common, createRng(3), d);
      expect(s.ladders.map((l) => l.par)).toEqual(PARS[d]);
      expect(new Set(s.ladders.flatMap((l) => [l.start, l.target])).size).toBe(10);
    }
  });

  it('refuses bad steps', () => {
    const s = fixed('COLD', 'WARM', 4);
    expect(enter(s, 'COL')).toEqual({ ok: false, reason: 'short' });
    s.current = '';
    expect(enter(s, 'WARM')).toEqual({ ok: false, reason: 'notOne' });
    s.current = '';
    expect(enter(s, 'COLQ')).toEqual({ ok: false, reason: 'unknown' });
    s.current = '';
    enter(s, 'CORD');
    expect(enter(s, 'COLD')).toEqual({ ok: false, reason: 'used' });
    expect(s.chain).toEqual(['COLD', 'CORD']);
  });

  it('scores par, over par and hints', () => {
    expect(ladderPoints(4, 4, 0)).toBe(400);
    expect(ladderPoints(4, 3, 0)).toBe(400);
    expect(ladderPoints(4, 6, 0)).toBe(350);
    expect(ladderPoints(4, 4, 2)).toBe(300);
    expect(ladderPoints(2, 20, 5)).toBe(20);

    const s = fixed('COLD', 'WARM', 4);
    for (const w of ['CORD', 'WORD', 'WORM']) expect(enter(s, w)).toMatchObject({ ok: true, solved: false });
    expect(enter(s, 'WARM')).toEqual({ ok: true, solved: true, points: 400 });
    expect(s.score).toBe(400);
    expect(nextLadder(s)).toBe(true);
    expect(s.over).toBe(true);
  });

  it('climbs back down', () => {
    const s = fixed('COLD', 'WARM', 4);
    enter(s, 'CORD');
    enter(s, 'WORD');
    expect(backTo(s, 0)).toBe(true);
    expect(s.chain).toEqual(['COLD']);
    expect(backTo(s, 0)).toBe(false);
  });

  it('hints follow a shortest path and cost points', () => {
    const s = fixed('COLD', 'WARM', 4);
    let guard = 0;
    while (s.chain[s.chain.length - 1] !== 'WARM' && guard++ < 10) {
      expect(takeHint(s, commonSet, all)?.ok).toBe(true);
      expect(commonSet.has(s.chain[s.chain.length - 1]!)).toBe(true);
    }
    expect(s.chain).toHaveLength(5);
    expect(s.hints).toBe(4);
    expect(s.score).toBe(ladderPoints(4, 4, 4));
  });

  it('can hint from an obscure word too', () => {
    const s = fixed('COLD', 'WARM', 4);
    const odd = [...all].find((w) => !commonSet.has(w) && oneApart(w, 'COLD') && distances('WARM', all).has(w));
    expect(odd).toBeTruthy();
    enter(s, odd!);
    expect(hintWord(s, commonSet, all)).toBeTruthy();
    expect(ladder(s).target).toBe('WARM');
  });
});
