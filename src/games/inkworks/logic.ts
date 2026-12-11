import { pick, shuffle } from '../shared/iq/rules';

/** Inkworks: put the machines in order so that each picture comes out as it should. */
export const N = 5;
/** A five-by-five picture, one bit a square. */
export type Pic = number;
export const FULL = (1 << (N * N)) - 1;
const at = (p: Pic, x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && !!(p & (1 << (y * N + x)));
export const has = at;
/** Make a picture by asking about each square. */
function draw(f: (x: number, y: number) => boolean): Pic {
  let p = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (f(x, y)) p |= 1 << (y * N + x);
  return p;
}
export const ink = (p: Pic) => {
  let n = 0;
  for (; p; p &= p - 1) n++;
  return n;
};

export type Machine = 'turn' | 'mirror' | 'flip' | 'negative' | 'slide' | 'drop' | 'grow' | 'hollow';
export const MACHINES: Record<Machine, (p: Pic) => Pic> = {
  turn: (p) => draw((x, y) => at(p, y, N - 1 - x)),
  mirror: (p) => draw((x, y) => at(p, N - 1 - x, y)),
  flip: (p) => draw((x, y) => at(p, x, N - 1 - y)),
  negative: (p) => ~p & FULL,
  slide: (p) => draw((x, y) => at(p, (x + N - 1) % N, y)),
  drop: (p) => {
    const tall = Array.from({ length: N }, (_, x) => [0, 1, 2, 3, 4].filter((y) => at(p, x, y)).length);
    return draw((x, y) => N - y <= tall[x]!);
  },
  grow: (p) => draw((x, y) => at(p, x, y) || at(p, x - 1, y) || at(p, x + 1, y) || at(p, x, y - 1) || at(p, x, y + 1)),
  hollow: (p) => draw((x, y) => at(p, x, y) && !(at(p, x - 1, y) && at(p, x + 1, y) && at(p, x, y - 1) && at(p, x, y + 1))),
};
export const run = (line: Machine[], p: Pic) => line.reduce((q, m) => MACHINES[m](q), p);

export interface Puzzle {
  ins: Pic[];
  outs: Pic[];
  /** Machines to choose from; each can be used once. */
  tray: Machine[];
  answer: Machine[];
}
export const solved = (p: Puzzle, line: Machine[]) => line.length === p.answer.length && p.ins.every((q, i) => run(line, q) === p.outs[i]);

/** How many ways of lining up the machines work. */
export function count(p: Puzzle): number {
  const go = (pics: Pic[], left: Machine[], n: number): number => (n === 0 ? (pics.every((q, i) => q === p.outs[i]) ? 1 : 0) : left.reduce((sum, m) => sum + go(pics.map(MACHINES[m]), left.filter((q) => q !== m), n - 1), 0));
  return go(p.ins, p.tray, p.answer.length);
}

export interface Band {
  slots: number;
  tray: number;
  pool: Machine[];
  examples: number;
}
export function bandFor(level: number): Band {
  const order: Machine[] = ['turn', 'mirror', 'negative', 'flip', 'drop', 'slide', 'grow', 'hollow'];
  const pool = order.slice(0, level < 3 ? 3 : level < 6 ? 4 : level < 9 ? 5 : level < 12 ? 6 : level < 15 ? 7 : 8);
  if (level < 3) return { slots: 2, tray: 3, pool, examples: 3 };
  if (level < 9) return { slots: 2, tray: 4, pool, examples: 3 };
  if (level < 14) return { slots: 3, tray: 4, pool, examples: 3 };
  if (level < 19) return { slots: 3, tray: 6, pool, examples: 3 };
  if (level < 25) return { slots: 4, tray: 6, pool, examples: 3 };
  return { slots: 4, tray: 8, pool, examples: 2 };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  for (let t = 0; ; t++) {
    const tray = shuffle(rng, b.pool).slice(0, b.tray);
    // The newest machine always gets an outing on the level it first appears.
    if (level < 16 && level % 3 === 0 && level && !tray.includes(b.pool[b.pool.length - 1]!)) continue;
    const answer = shuffle(rng, tray).slice(0, b.slots);
    const ins = Array.from({ length: b.examples }, () => blob(rng));
    const outs = ins.map((p) => run(answer, p));
    if (outs.some((p, i) => ink(p) < 4 || ink(p) > 21 || p === ins[i])) continue;
    const p = { ins, outs, tray, answer };
    // Some machines don't mind which goes first, so more than one order can be right.
    if (count(p) <= 2 + Math.floor(t / 40)) return p;
  }
}
/** A joined-up splodge, so that it looks like something. */
function blob(rng: () => number): Pic {
  let p: Pic = 1 << (Math.floor(1 + rng() * 3) * N + Math.floor(1 + rng() * 3));
  const size = 5 + Math.floor(rng() * 4);
  while (ink(p) < size) {
    const edge: number[] = [];
    const grown = MACHINES.grow(p) & ~p;
    for (let i = 0; i < N * N; i++) if (grown & (1 << i)) edge.push(i);
    p |= 1 << pick(rng, edge);
  }
  return p;
}

export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
