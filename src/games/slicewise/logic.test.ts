import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { area, facesOf, makePuzzle, same, section, SOLIDS } from './logic';

describe('slicewise', () => {
  it('cuts the shapes it should', () => {
    expect(section(SOLIDS.cube, { tilt: 0, turn: 0, lift: 0 })).toHaveLength(4);
    expect(section(SOLIDS.cube, { tilt: 4, turn: 1, lift: 0 }).length).toBeGreaterThan(3);
    expect(section(SOLIDS.tetra, { tilt: 0, turn: 0, lift: 0 })).toHaveLength(4);
    expect(area(section(SOLIDS.cube, { tilt: 0, turn: 0, lift: 2 }))).toBeCloseTo(2.25);
    expect(section(SOLIDS.cube, { tilt: 0, turn: 0, lift: 0 }).length && facesOf(SOLIDS.cube)).toHaveLength(6);
    expect(facesOf(SOLIDS.cylinder)).toHaveLength(26);
  });

  it('knows equal shapes from unequal ones', () => {
    const cut = (tilt: number, turn = 0, lift = 0) => section(SOLIDS.cube, { tilt, turn, lift });
    expect(same(cut(3), cut(3, 3))).toBe(true);
    expect(same(cut(0), cut(3))).toBe(false);
    expect(same(cut(0), cut(0, 0, 2))).toBe(true);
    expect(same(cut(0), [])).toBe(false);
  });

  it('every level starts unsolved and its answer solves it', () => {
    for (let level = 0; level < 32; level++)
      for (let seed = 0; seed < 4; seed++) {
        const p = makePuzzle(createRng(level * 31 + seed), level);
        const solid = SOLIDS[p.shape];
        expect(same(p.target, section(solid, p.answer)), `level ${level}`).toBe(true);
        expect(same(p.target, section(solid, p.start))).toBe(false);
      }
  }, 30_000);
});
