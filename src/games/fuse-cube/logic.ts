import { POINTS_PER_LEVEL } from '../tile-fuse/logic';

/**
 * Fuse Cube rules: Tile Fuse in three dimensions.
 * - An n×n×n cube; each cell is empty (0) or holds a tile level (1, 2, 3, …).
 * - A move slides every tile as far as it can along one of six directions:
 *   either way along the x, y or z axis.
 * - Two equal tiles that collide fuse into one tile of the next level.
 *   A tile fuses at most once per move.
 * - After any move that changed the cube, a new level-1 tile (sometimes
 *   level 2) appears in a random empty cell.
 * - The run ends when no move can change the cube.
 *
 * Cells are indexed `z * n * n + y * n + x`; z = 0 is the bottom layer.
 */

export { POINTS_PER_LEVEL };

export type Axis = 'x' | 'y' | 'z';
export type CubeDir = `${Axis}${'+' | '-'}`;
export const CUBE_DIRS: CubeDir[] = ['x+', 'x-', 'y+', 'y-', 'z+', 'z-'];

export type Cube = number[];

export interface TileMove {
  from: number;
  to: number;
  /** Level before fusing. */
  level: number;
}

export interface SlideResult {
  cube: Cube;
  moved: boolean;
  gained: number;
  moves: TileMove[];
  /** Cells that received a fused tile this move. */
  fused: number[];
}

export interface CubeState {
  size: number;
  cube: Cube;
  score: number;
  highest: number;
  over: boolean;
}

export const emptyCube = (size: number): Cube => new Array<number>(size ** 3).fill(0);

export const cellIndex = (size: number, x: number, y: number, z: number) => (z * size + y) * size + x;

export function cellCoords(size: number, idx: number): { x: number; y: number; z: number } {
  return { x: idx % size, y: Math.floor(idx / size) % size, z: Math.floor(idx / (size * size)) };
}

/** Cell indices for each line along the move's axis, ordered from the face tiles slide towards. */
function lines(size: number, dir: CubeDir): number[][] {
  const axis = dir[0] as Axis;
  const forward = dir[1] === '+';
  const out: number[][] = [];
  for (let a = 0; a < size; a++) {
    for (let b = 0; b < size; b++) {
      const line: number[] = [];
      for (let k = 0; k < size; k++) {
        const t = forward ? size - 1 - k : k; // the face being slid towards comes first
        if (axis === 'x') line.push(cellIndex(size, t, a, b));
        else if (axis === 'y') line.push(cellIndex(size, a, t, b));
        else line.push(cellIndex(size, a, b, t));
      }
      out.push(line);
    }
  }
  return out;
}

export function slide(cube: Cube, size: number, dir: CubeDir): SlideResult {
  const next = emptyCube(size);
  const moves: TileMove[] = [];
  const fused: number[] = [];
  let gained = 0;
  let moved = false;

  for (const line of lines(size, dir)) {
    let target = 0; // next free slot in this line
    let lastLevel = 0; // level at slot target-1 that may still fuse
    for (const idx of line) {
      const level = cube[idx]!;
      if (!level) continue;
      if (lastLevel === level) {
        const dest = line[target - 1]!;
        next[dest] = level + 1;
        gained += POINTS_PER_LEVEL * (level + 1);
        fused.push(dest);
        moves.push({ from: idx, to: dest, level });
        moved = true;
        lastLevel = 0;
      } else {
        const dest = line[target]!;
        next[dest] = level;
        moves.push({ from: idx, to: dest, level });
        if (dest !== idx) moved = true;
        lastLevel = level;
        target++;
      }
    }
  }
  return { cube: next, moved, gained, moves, fused };
}

export function emptyCells(cube: Cube): number[] {
  const out: number[] = [];
  cube.forEach((v, i) => !v && out.push(i));
  return out;
}

/** Place a new tile; returns its index or -1 if the cube is full. */
export function spawn(cube: Cube, rng: () => number): number {
  const free = emptyCells(cube);
  if (free.length === 0) return -1;
  const idx = free[Math.floor(rng() * free.length)]!;
  cube[idx] = rng() < 0.12 ? 2 : 1;
  return idx;
}

export function canMove(cube: Cube, size: number): boolean {
  const layer = size * size;
  for (let i = 0; i < cube.length; i++) {
    const v = cube[i]!;
    if (!v) return true;
    const { x, y, z } = cellCoords(size, i);
    if (x < size - 1 && cube[i + 1] === v) return true;
    if (y < size - 1 && cube[i + size] === v) return true;
    if (z < size - 1 && cube[i + layer] === v) return true;
  }
  return false;
}

export function createCubeState(size: number, rng: () => number): CubeState {
  const cube = emptyCube(size);
  spawn(cube, rng);
  spawn(cube, rng);
  return { size, cube, score: 0, highest: Math.max(...cube), over: false };
}

export interface TurnResult extends SlideResult {
  spawned: number;
}

/** Apply a full turn (slide + spawn + game-over check). Mutates state. */
export function playTurn(state: CubeState, dir: CubeDir, rng: () => number): TurnResult | null {
  if (state.over) return null;
  const result = slide(state.cube, state.size, dir);
  if (!result.moved) return null;
  state.cube = result.cube;
  state.score += result.gained;
  const spawned = spawn(state.cube, rng);
  state.highest = Math.max(...state.cube);
  state.over = !canMove(state.cube, state.size);
  return { ...result, spawned };
}

/** Board side length from the player's choice ('3' or '4'). */
export const sizeFromVariant = (variant: string): number => (variant === '4' ? 4 : 3);

/**
 * Screen direction of each move for a projection where +x points along
 * (a, b), +y along (-a, b) and +z straight up. Swipes pick the closest one.
 */
export function screenVectors(a: number, b: number): Record<CubeDir, { x: number; y: number }> {
  const n = (x: number, y: number) => {
    const l = Math.hypot(x, y);
    return { x: x / l, y: y / l };
  };
  return {
    'x+': n(a, b),
    'x-': n(-a, -b),
    'y+': n(-a, b),
    'y-': n(a, -b),
    'z+': { x: 0, y: -1 },
    'z-': { x: 0, y: 1 },
  };
}

export function swipeToDir(dx: number, dy: number, vectors: Record<CubeDir, { x: number; y: number }>): CubeDir {
  let best: CubeDir = 'x+';
  let bestDot = -Infinity;
  for (const d of CUBE_DIRS) {
    const dot = dx * vectors[d].x + dy * vectors[d].y;
    if (dot > bestDot) {
      bestDot = dot;
      best = d;
    }
  }
  return best;
}
