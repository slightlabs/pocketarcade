import { shuffle } from '../shared/iq/rules';

/** Tumbledie: roll a die so that the right face is up on every goal. */
export interface Die {
  top: number;
  /** The face pointing up the screen. */
  north: number;
  east: number;
}
export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** Opposite faces add up to seven. */
export function roll(d: Die, dir: Dir): Die {
  if (dir === 'right') return { top: 7 - d.east, north: d.north, east: d.top };
  if (dir === 'left') return { top: d.east, north: d.north, east: 7 - d.top };
  if (dir === 'up') return { top: 7 - d.north, north: d.top, east: d.east };
  return { top: d.north, north: 7 - d.top, east: d.east };
}

export interface Puzzle {
  n: number;
  walls: Set<number>;
  /** Cell to the number that must land face up there. */
  goals: Map<number, number>;
  /** Cells the die may only enter with this number landing up. */
  locks: Map<number, number>;
  start: number;
  par: number;
}
export interface State {
  at: number;
  die: Die;
  /** Goals done so far. */
  done: number[];
}
export const FIRST: Die = { top: 1, north: 2, east: 3 };
export const begin = (p: Puzzle): State => ({ at: p.start, die: FIRST, done: [] });

/** Roll one step, or null if the way is blocked. */
export function step(p: Puzzle, s: State, dir: Dir): State | null {
  const x = (s.at % p.n) + DIRS[dir][0];
  const y = Math.floor(s.at / p.n) + DIRS[dir][1];
  const at = y * p.n + x;
  if (x < 0 || y < 0 || x >= p.n || y >= p.n || p.walls.has(at)) return null;
  const die = roll(s.die, dir);
  if (p.locks.has(at) && p.locks.get(at) !== die.top) return null;
  const done = p.goals.get(at) === die.top && !s.done.includes(at) ? [...s.done, at].sort((a, b) => a - b) : s.done;
  return { at, die, done };
}
/** The shortest way to finish from here. */
export function solve(p: Puzzle, from: State = begin(p), cap = 40): Dir[] | null {
  const key = (s: State) => `${s.at} ${s.die.top}${s.die.north} ${s.done.join()}`;
  const seen = new Set([key(from)]);
  let edge: { s: State; path: Dir[] }[] = [{ s: from, path: [] }];
  for (let depth = 0; depth <= cap && edge.length; depth++) {
    const next: typeof edge = [];
    for (const { s, path } of edge) {
      if (s.done.length === p.goals.size) return path;
      for (const dir of Object.keys(DIRS) as Dir[]) {
        const t = step(p, s, dir);
        if (!t || seen.has(key(t))) continue;
        seen.add(key(t));
        next.push({ s: t, path: [...path, dir] });
      }
    }
    edge = next;
  }
  return null;
}

export interface Band {
  n: number;
  goals: number;
  walls: number;
  locks: number;
  /** Fewest rolls a level should need. */
  least: number;
}
export function bandFor(level: number): Band {
  const n = level < 6 ? 4 : level < 18 ? 5 : 6;
  return { n, goals: level < 6 ? 1 : level < 16 ? 2 : 3, walls: Math.round(n * n * 0.16), locks: level < 10 ? 0 : Math.min(3, 1 + Math.floor((level - 10) / 6)), least: Math.min(22, 3 + Math.floor(level * 0.65)) };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  let best: Puzzle | null = null;
  for (let t = 0; t < 40; t++) {
    const cells = shuffle(rng, Array.from({ length: b.n * b.n }, (_, i) => i));
    const face = () => 1 + Math.floor(rng() * 6);
    const p: Puzzle = { n: b.n, start: cells.pop()!, walls: new Set(), goals: new Map(), locks: new Map(), par: 0 };
    for (let i = 0; i < b.goals; i++) p.goals.set(cells.pop()!, face());
    for (let i = 0; i < b.walls; i++) p.walls.add(cells.pop()!);
    for (let i = 0; i < b.locks; i++) p.locks.set(cells.pop()!, face());
    const path = solve(p);
    if (!path) continue;
    p.par = path.length;
    if (p.par >= b.least && p.par <= b.least + 4) return p;
    if (!best || Math.abs(p.par - b.least) < Math.abs(best.par - b.least)) best = p;
  }
  return best ?? makePuzzle(rng, level);
}

export const starsFor = (rolls: number, par: number) => (rolls <= par ? 3 : rolls <= par + 2 + Math.floor(par / 4) ? 2 : 1);
