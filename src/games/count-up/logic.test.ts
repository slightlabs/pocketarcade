import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { ROUND_POINTS, makeRound, roundPoints } from './logic';

describe('count up', () => {
  it('shows exactly `count` of the asked shape', () => {
    const rng = createRng(3);
    for (const level of ['easy', 'normal', 'hard'] as const)
      for (let k = 0; k < 30; k++) {
        const r = makeRound(level, rng);
        expect(r.things.filter((t) => t.shape === r.shape)).toHaveLength(r.count);
        if (level === 'easy') expect(r.things).toHaveLength(r.count);
        if (level !== 'hard') expect(r.things.filter((t) => t.shape === r.shape).every((t) => t.colour === r.colour)).toBe(true);
      }
  });

  it('keeps counts in range and choices fair', () => {
    const rng = createRng(4);
    const range = { easy: [1, 5], normal: [2, 10], hard: [4, 15] } as const;
    for (const level of ['easy', 'normal', 'hard'] as const)
      for (let k = 0; k < 40; k++) {
        const r = makeRound(level, rng);
        expect(r.count).toBeGreaterThanOrEqual(range[level][0]);
        expect(r.count).toBeLessThanOrEqual(range[level][1]);
        expect(new Set(r.choices).size).toBe(3);
        expect(r.choices).toContain(r.count);
        expect(r.choices.every((c) => c >= 1)).toBe(true);
        expect([...r.choices].sort((a, b) => a - b)).toEqual(r.choices);
      }
  });

  it('spreads things apart inside the scene', () => {
    const r = makeRound('hard', createRng(9));
    for (const t of r.things) {
      expect(t.x).toBeGreaterThan(0);
      expect(t.x).toBeLessThan(1);
      expect(t.y).toBeGreaterThan(0);
      expect(t.y).toBeLessThan(1);
    }
    for (let i = 0; i < r.things.length; i++)
      for (let j = i + 1; j < r.things.length; j++) {
        const a = r.things[i]!;
        const b = r.things[j]!;
        expect(a.x !== b.x || a.y !== b.y).toBe(true);
      }
  });

  it('avoids repeating the last count', () => {
    const rng = createRng(1);
    for (let k = 0; k < 30; k++) expect(makeRound('easy', rng, 3).count).not.toBe(3);
  });

  it('scores first and second tries', () => {
    expect(roundPoints('normal', 1)).toBe(ROUND_POINTS.normal);
    expect(roundPoints('normal', 2)).toBe(8);
    expect(roundPoints('normal', 3)).toBe(0);
  });
});

describe('counting trail', () => {
  it('every stage makes answerable rounds whose answer matches the picture', async () => {
    const { STAGES, TRAIL_ROUNDS, makeTrailRound } = await import('./logic');
    const rng = createRng(11);
    STAGES.forEach((st, i) => {
      for (let k = 0; k < TRAIL_ROUNDS * 3; k++) {
        const r = makeTrailRound(i, rng, k);
        expect(st.kinds, `stage ${i + 1}`).toContain(r.kind);
        expect(r.choices).toContain(r.answer);
        expect(new Set(r.choices).size).toBe(3);
        expect(r.choices.every((c) => c >= 1)).toBe(true);
        const left = r.things.filter((t) => t.shape === r.shape).length;
        if (r.kind === 'count' || r.kind === 'flash') expect(left).toBe(r.answer);
        if (r.kind === 'ten') expect(left + r.answer).toBe(10);
        if (r.kind === 'add' || r.kind === 'more') {
          const right = r.things.filter((t) => t.shape === r.shape2).length;
          expect(r.kind === 'add' ? left + right : left - right).toBe(r.answer);
          expect(r.answer).toBeGreaterThan(0);
          // The groups stay on their own side.
          expect(r.things.filter((t) => t.shape === r.shape).every((t) => t.x < 0.5)).toBe(true);
        }
      }
    });
  });

  it('stars for first-try answers', async () => {
    const { stageStars } = await import('./logic');
    expect(stageStars(6)).toBe(3);
    expect(stageStars(4)).toBe(2);
    expect(stageStars(1)).toBe(1);
  });
});
