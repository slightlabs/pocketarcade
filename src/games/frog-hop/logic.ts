import { pick, shuffle } from '../shared/iq/rules';

/** Frog Hop: get along a number line with the hops you have. */
export interface Puzzle {
  from: number;
  to: number;
  /** The line runs from 0 to here. */
  max: number;
  hops: number[];
  /** Numbers the frog may not land on. */
  crocs: number[];
  par: number;
}
export const canLand = (p: Pick<Puzzle, 'max' | 'crocs'>, n: number) => n >= 0 && n <= p.max && !p.crocs.includes(n);
/** The fewest hops that get there. */
export function solve(p: Omit<Puzzle, 'par'>, from = p.from): number[] | null {
  const back = new Map<number, { prev: number; hop: number }>([[from, { prev: -1, hop: 0 }]]);
  const queue = [from];
  for (const n of queue) {
    if (n === p.to) {
      const path: number[] = [];
      for (let k = n; k !== from; k = back.get(k)!.prev) path.unshift(back.get(k)!.hop);
      return path;
    }
    for (const hop of p.hops) {
      const to = n + hop;
      if (!canLand(p, to) || back.has(to)) continue;
      back.set(to, { prev: n, hop });
      queue.push(to);
    }
  }
  return null;
}

export interface Band {
  max: number;
  hops: number[];
  crocs: number;
  /** Fewest and most hops a puzzle should need. */
  par: [number, number];
}
const BANDS: Band[] = [
  { max: 20, hops: [-1, 1, 5], crocs: 0, par: [2, 4] },
  { max: 20, hops: [-5, -1, 1, 5], crocs: 1, par: [3, 5] },
  { max: 100, hops: [-1, 1, 10], crocs: 0, par: [3, 6] },
  { max: 100, hops: [-10, -1, 1, 10], crocs: 1, par: [4, 7] },
  { max: 100, hops: [-10, -2, 5, 10], crocs: 2, par: [4, 7] },
  { max: 100, hops: [-10, 9, 11], crocs: 2, par: [4, 7] },
  { max: 1000, hops: [-1, 1, 10, 100], crocs: 0, par: [5, 9] },
  { max: 1000, hops: [-100, -10, 1, 10, 100], crocs: 2, par: [5, 9] },
  { max: 1000, hops: [-100, -25, 50, 100], crocs: 3, par: [5, 9] },
  { max: 1000, hops: [-99, -10, 1, 101], crocs: 3, par: [5, 9] },
];
export const bandFor = (level: number) => BANDS[Math.min(BANDS.length - 1, Math.floor(level / 3))]!;

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const unit = b.hops.every((h) => h % 25 === 0) ? 25 : 1;
  for (;;) {
    const any = () => Math.floor(rng() * (b.max / unit + 1)) * unit;
    const from = any();
    const p = { from, to: any(), max: b.max, hops: b.hops, crocs: [] as number[] };
    // Far enough that the big hops are worth using.
    if (Math.abs(p.to - from) < (b.max > 20 ? Math.max(...b.hops) : 3)) continue;
    const path = solve(p);
    if (!path || path.length < b.par[0] || path.length > b.par[1]) continue;
    // Crocodiles lie in wait where the frog would like to land.
    const stops = path.map((_, i) => from + path.slice(0, i + 1).reduce((x, y) => x + y, 0)).slice(0, -1);
    const near = [...stops, ...b.hops.map((h) => from + h)].filter((n) => n > 0 && n < b.max && n !== p.to && n !== from);
    while (p.crocs.length < b.crocs) {
      const c = pick(rng, near);
      if (!p.crocs.includes(c)) p.crocs.push(c);
      else if (new Set(near).size <= b.crocs) break;
    }
    p.crocs = shuffle(rng, p.crocs);
    const way = solve(p);
    if (way && way.length <= b.par[1] + 1) return { ...p, par: way.length };
  }
}
