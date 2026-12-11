import { pick, shuffle } from '../shared/iq/rules';

/** Treasure Steps: co-ordinates and directions on an island. Squares count from 0 at the bottom left. */
export const N = 6;
export type Mode = 'spot' | 'path' | 'turn';
/** A step: N E S W by compass; F1–F3 forward, L and R turn on the spot. */
export type Step = 'N' | 'E' | 'S' | 'W' | 'F1' | 'F2' | 'F3' | 'L' | 'R';
export interface At {
  x: number;
  y: number;
  /** 0 north, 1 east, 2 south, 3 west. */
  dir: number;
}
export interface Puzzle {
  mode: Mode;
  start: At;
  chest: { x: number; y: number };
  rocks: Set<number>;
  /** The chest is buried: only its co-ordinates are told. */
  buried: boolean;
  /** Told how far from the palm, rather than by co-ordinates. */
  near: { x: number; y: number } | null;
  /** The fewest steps. */
  par: number;
}
export const cell = (x: number, y: number) => y * N + x;
export const DIRS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;
export const COMPASS = ['N', 'E', 'S', 'W'] as const;
export const MAX_STEPS = 12;

export function stepsFor(mode: Mode): Step[] {
  return mode === 'turn' ? ['L', 'F1', 'F2', 'F3', 'R'] : ['W', 'N', 'S', 'E'];
}
/** Each square passed through in one step, or null for a bump. */
export function go(p: Pick<Puzzle, 'rocks'>, at: At, step: Step): At[] | null {
  if (step === 'L' || step === 'R') return [{ ...at, dir: (at.dir + (step === 'L' ? 3 : 1)) % 4 }];
  const c = (COMPASS as readonly string[]).indexOf(step);
  const dir = c >= 0 ? c : at.dir;
  const out: At[] = [];
  let { x, y } = at;
  for (let k = c >= 0 ? 1 : Number(step[1]); k > 0; k--) {
    x += DIRS[dir]![0];
    y += DIRS[dir]![1];
    if (x < 0 || y < 0 || x >= N || y >= N || p.rocks.has(cell(x, y))) return null;
    out.push({ x, y, dir });
  }
  return out;
}

/** The shortest list of steps, or null. */
export function solve(p: Puzzle, from: At = p.start): Step[] | null {
  const key = (a: At) => cell(a.x, a.y) * 4 + a.dir;
  const seen = new Set([key(from)]);
  let edge: [At, Step[]][] = [[from, []]];
  while (edge.length) {
    const next: typeof edge = [];
    for (const [at, list] of edge) {
      if (at.x === p.chest.x && at.y === p.chest.y) return list;
      for (const s of stepsFor(p.mode)) {
        const to = go(p, at, s)?.at(-1);
        if (!to || seen.has(key(to))) continue;
        seen.add(key(to));
        next.push([to, [...list, s]]);
      }
    }
    edge = next;
  }
  return null;
}

export function makePuzzle(rng: () => number, level: number, i: number): Puzzle {
  const r = () => Math.floor(rng() * N);
  const mode: Mode = level < 5 ? 'spot' : level < 14 ? 'path' : level < 24 ? 'turn' : i % 2 ? 'path' : 'turn';
  const rocks = level < 5 ? 0 : level < 8 ? 4 : level < 14 ? 8 : level < 17 ? 3 : 7;
  const low = mode === 'path' ? Math.min(8, 3 + Math.floor((level - 5) / 2)) : Math.min(6, 3 + Math.floor((level - 14) / 4));
  for (let t = 0; ; t++) {
    const start: At = { x: r(), y: r(), dir: mode === 'turn' ? Math.floor(rng() * 4) : 1 };
    const chest = { x: r(), y: r() };
    if (chest.x === start.x && chest.y === start.y) continue;
    const spare = Array.from({ length: N * N }, (_, c) => c).filter((c) => c !== cell(start.x, start.y) && c !== cell(chest.x, chest.y));
    const p: Puzzle = { mode, start, chest, rocks: new Set(shuffle(rng, spare).slice(0, rocks)), buried: mode === 'spot' || level >= 20 || (level >= 11 && level < 14), near: null, par: 0 };
    if (mode === 'spot') {
      if (Math.abs(chest.x - chest.y) < 1) continue;
      if (level >= 3) {
        const x = r();
        const y = r();
        if (x === chest.x || y === chest.y || (x === start.x && y === start.y)) continue;
        p.near = { x, y };
      }
      return p;
    }
    const way = solve(p);
    if (!way || way.length > MAX_STEPS - 3 || way.length < low - (t > 200 ? 2 : 0)) continue;
    // Sometimes make it bend.
    if (pick(rng, [0, 1]) && new Set(way).size < 2) continue;
    p.par = way.length;
    return p;
  }
}
