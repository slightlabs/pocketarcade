import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  canMove,
  cellCoords,
  cellIndex,
  createCubeState,
  CUBE_DIRS,
  emptyCube,
  playTurn,
  POINTS_PER_LEVEL,
  screenVectors,
  sizeFromVariant,
  slide,
  spawn,
  swipeToDir,
} from './logic';

const N = 3;
const at = (x: number, y: number, z: number) => cellIndex(N, x, y, z);
const cubeWith = (cells: [number, number, number, number][]) => {
  const c = emptyCube(N);
  for (const [x, y, z, v] of cells) c[at(x, y, z)] = v;
  return c;
};

describe('fuse cube logic', () => {
  it('indexes cells and converts back', () => {
    for (let i = 0; i < 27; i++) {
      const { x, y, z } = cellCoords(N, i);
      expect(cellIndex(N, x, y, z)).toBe(i);
    }
    expect(cellCoords(N, at(2, 1, 0))).toEqual({ x: 2, y: 1, z: 0 });
  });

  it('slides along each of the six directions', () => {
    const c = cubeWith([[1, 1, 1, 1]]);
    const expected = {
      'x+': at(2, 1, 1),
      'x-': at(0, 1, 1),
      'y+': at(1, 2, 1),
      'y-': at(1, 0, 1),
      'z+': at(1, 1, 2),
      'z-': at(1, 1, 0),
    } as const;
    for (const d of CUBE_DIRS) {
      const r = slide(c, N, d);
      expect(r.moved).toBe(true);
      expect(r.cube[expected[d]]).toBe(1);
      expect(r.cube.filter(Boolean)).toHaveLength(1);
    }
  });

  it('fuses equal tiles between layers and scores', () => {
    const r = slide(cubeWith([[0, 0, 0, 2], [0, 0, 2, 2]]), N, 'z-');
    expect(r.cube[at(0, 0, 0)]).toBe(3);
    expect(r.gained).toBe(POINTS_PER_LEVEL * 3);
    expect(r.fused).toEqual([at(0, 0, 0)]);
  });

  it('fuses each tile at most once per move, from the side tiles move towards', () => {
    const r = slide(cubeWith([[0, 0, 0, 1], [1, 0, 0, 1], [2, 0, 0, 1]]), N, 'x+');
    expect(r.cube[at(2, 0, 0)]).toBe(2);
    expect(r.cube[at(1, 0, 0)]).toBe(1);
    expect(r.cube[at(0, 0, 0)]).toBe(0);
  });

  it('reports no movement when nothing can slide that way', () => {
    const r = slide(cubeWith([[0, 0, 0, 1], [0, 0, 1, 2]]), N, 'z-');
    expect(r.moved).toBe(false);
  });

  it('only ends when no neighbour on any axis matches', () => {
    const full = emptyCube(N).map((_, i) => {
      const { x, y, z } = cellCoords(N, i);
      return ((x + y + z) % 2) + 1; // a 3D checkerboard: no equal neighbours
    });
    expect(canMove(full, N)).toBe(false);
    const stacked = [...full];
    stacked[at(0, 0, 1)] = stacked[at(0, 0, 0)]!; // equal only along z
    expect(canMove(stacked, N)).toBe(true);
    const gap = [...full];
    gap[at(2, 2, 2)] = 0;
    expect(canMove(gap, N)).toBe(true);
  });

  it('spawns into empty cells only and starts with two tiles', () => {
    const rng = createRng(7);
    const s = createCubeState(N, rng);
    expect(s.cube.filter(Boolean)).toHaveLength(2);
    const full = new Array(27).fill(1);
    expect(spawn(full, rng)).toBe(-1);
  });

  it('plays turns until the cube locks up', () => {
    const rng = createRng(42);
    const s = createCubeState(N, rng);
    let turns = 0;
    while (!s.over && turns < 100000) {
      const t = playTurn(s, CUBE_DIRS[turns % 6]!, rng) ?? CUBE_DIRS.map((d) => playTurn(s, d, rng)).find(Boolean);
      if (!t) break;
      turns++;
    }
    expect(s.over).toBe(true);
    expect(s.score).toBeGreaterThan(0);
    expect(s.highest).toBeGreaterThanOrEqual(3);
    expect(playTurn(s, 'x+', rng)).toBeNull();
  });

  it('maps the variant to a cube size', () => {
    expect(sizeFromVariant('3')).toBe(3);
    expect(sizeFromVariant('4')).toBe(4);
    expect(sizeFromVariant('')).toBe(3);
  });

  it('turns a swipe into the closest on-screen direction', () => {
    const v = screenVectors(60, 25);
    expect(swipeToDir(0, -40, v)).toBe('z+');
    expect(swipeToDir(0, 40, v)).toBe('z-');
    expect(swipeToDir(40, 20, v)).toBe('x+');
    expect(swipeToDir(-40, -20, v)).toBe('x-');
    expect(swipeToDir(-40, 20, v)).toBe('y+');
    expect(swipeToDir(40, -20, v)).toBe('y-');
  });
});
