import { describe, expect, it } from 'vitest';
import { clampPiece, FIGURES, GOAL, newCareer, overlap, raster, SIZES, startPieces, unlockedTo, type Piece } from './logic';

describe('Shadowplay', () => {
  it('every figure is matched exactly by its own pieces, and not by the starting tray', () => {
    for (const f of FIGURES) {
      const t = raster(f.pieces);
      expect(overlap(raster(f.pieces.map((p) => ({ ...p }))), t)).toBe(1);
      expect(overlap(raster(startPieces(f)), t)).toBeLessThan(GOAL);
    }
  });

  it('every figure sits on the snap grid and inside the wall, so it can be reached', () => {
    for (const f of FIGURES)
      for (const p of f.pieces) {
        const q: Piece = { ...p };
        clampPiece(q);
        expect(q).toEqual(p);
      }
  });

  it('a piece nearer the lamp casts a bigger shadow', () => {
    const area = (size: number) => raster([{ shape: 'square', x: 150, y: 150, size, rot: 0 }]).reduce((a, b) => a + b, 0);
    for (let s = 1; s < SIZES.length; s++) expect(area(s)).toBeGreaterThan(area(s - 1));
  });

  it('a near miss scores high but not a match; a far one scores low', () => {
    const f = FIGURES[1]!;
    const t = raster(f.pieces);
    const nudged = f.pieces.map((p) => ({ ...p, x: p.x + 6 }));
    expect(overlap(raster(nudged), t)).toBeGreaterThan(0.75);
    const far = f.pieces.map((p) => ({ ...p, x: p.x + 60 }));
    expect(overlap(raster(far), t)).toBeLessThan(0.3);
  });

  it('unlocks one figure at a time', () => {
    const c = newCareer();
    expect(unlockedTo(c)).toBe(0);
    c.stars[0] = 2;
    expect(unlockedTo(c)).toBe(1);
  });
});
