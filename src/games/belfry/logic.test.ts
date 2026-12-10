import { describe, expect, it } from 'vitest';
import { allowed, applyChange, changesFor, distances, fewest, NAMED, PARS, PEAL_COUNT, pealAt, rounds, starsFor, tipFrom } from './logic';

describe('belfry', () => {
  it('a change swaps neighbouring pairs and no bell moves twice', () => {
    expect(applyChange([1, 2, 3, 4], [0, 2])).toEqual([2, 1, 4, 3]);
    expect(applyChange([1, 2, 3, 4], [0, 1])).toBeNull();
    expect(changesFor(4).length).toBe(4); // 12, 23, 34, 12+34
  });

  it('rules: the treble fixed, or the hunt bell moving every change', () => {
    expect(allowed([1, 2, 3, 4], [0], 'fixed')).toBe(false);
    expect(allowed([1, 2, 3, 4], [2], 'fixed')).toBe(true);
    expect(allowed([1, 2, 3, 4], [2], 'hunt')).toBe(false);
    expect(allowed([2, 1, 3, 4], [1], 'hunt')).toBe(true);
  });

  it('named rows', () => {
    expect(NAMED.queens!(6)).toEqual([1, 3, 5, 2, 4, 6]);
    expect(NAMED.tittums!(8)).toEqual([1, 5, 2, 6, 3, 7, 4, 8]);
    expect(NAMED.kings!(6)).toEqual([5, 3, 1, 2, 4, 6]);
  });

  it('fewest changes: plain hunt takes n changes to backrounds', () => {
    expect(fewest(4, [4, 3, 2, 1], 'free')).toBe(4);
    expect(fewest(4, rounds(4), 'free')).toBe(0);
  });

  it('every peal can be rung, and is a different row from rounds', () => {
    for (let k = 0; k < PEAL_COUNT; k++) {
      const p = pealAt(k);
      expect(p.par, `${k + 1} ${p.name}`).toBeGreaterThan(0);
      expect(fewest(p.bells, p.target, p.rule), `par ${k + 1}`).toBe(PARS[k]);
      expect([...p.target].sort()).toEqual(rounds(p.bells));
      if (p.rule === 'fixed') expect(p.target[0]).toBe(1);
    }
  }, 30000);

  it('following tips rings the peal in par', () => {
    for (const k of [6, 15, 20]) {
      const p = pealAt(k);
      const dist = distances(p.bells, p.target, p.rule);
      let row = rounds(p.bells);
      let steps = 0;
      while (row.join('') !== p.target.join('') && steps < 40) {
        const ch = tipFrom(row, p.rule, dist)!;
        expect(allowed(row, ch, p.rule)).toBe(true);
        row = applyChange(row, ch)!;
        steps++;
      }
      expect(steps).toBe(p.par);
    }
  });

  it('stars from changes against par', () => {
    expect(starsFor(4, 4)).toBe(3);
    expect(starsFor(6, 4)).toBe(2);
    expect(starsFor(7, 4)).toBe(1);
  });
});
