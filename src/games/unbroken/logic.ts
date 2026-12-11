import { pick } from '../shared/iq/rules';

/** Unbroken: go along every line the right number of times, in one stroke. */
export interface Edge {
  a: number;
  b: number;
  /** How many times it must be drawn. */
  times: 1 | 2;
  /** Only from a to b. */
  oneWay: boolean;
}
export interface Puzzle {
  cols: number;
  rows: number;
  edges: Edge[];
  /** One way to do it, dot by dot. */
  answer: number[];
}
export interface Band {
  cols: number;
  rows: number;
  length: number;
  /** Share of lines that go one way. */
  oneWay: number;
  /** Most lines to be drawn twice. */
  twice: number;
}
export function bandFor(level: number): Band {
  const [cols, rows] = level < 6 ? [3, 3] : level < 12 ? [3, 4] : level < 20 ? [4, 4] : [4, 5];
  return { cols: cols!, rows: rows!, length: Math.min(34, 7 + Math.floor(level * 0.75)), oneWay: level < 8 ? 0 : Math.min(0.5, 0.15 + (level - 8) * 0.015), twice: level < 15 ? 0 : Math.min(5, 1 + Math.floor((level - 15) / 4)) };
}

/** The line to take from one dot to another, if there is one left. */
export function lineFor(p: Puzzle, used: number[], from: number, to: number): number {
  return p.edges.findIndex((e, i) => used[i]! < e.times && ((e.a === from && e.b === to) || (!e.oneWay && e.b === from && e.a === to)));
}
/** How often each line has been drawn by a stroke; null if the stroke breaks a rule. */
export function drawn(p: Puzzle, path: number[]): number[] | null {
  const used = p.edges.map(() => 0);
  for (let i = 1; i < path.length; i++) {
    const e = lineFor(p, used, path[i - 1]!, path[i]!);
    if (e < 0) return null;
    used[e]!++;
  }
  return used;
}
export const finished = (p: Puzzle, path: number[]) => !!drawn(p, path)?.every((n, i) => n === p.edges[i]!.times);

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const dots = b.cols * b.rows;
  for (;;) {
    let at = Math.floor(rng() * dots);
    const answer = [at];
    const edges: Edge[] = [];
    let twice = 0;
    const find = (x: number, y: number) => edges.find((e) => (e.a === x && e.b === y) || (e.a === y && e.b === x));
    while (answer.length <= b.length) {
      const x = at % b.cols;
      const y = Math.floor(at / b.cols);
      const next: number[] = [];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= b.cols || ny >= b.rows) continue;
          const to = ny * b.cols + nx;
          const e = find(at, to);
          if (e && (e.times === 2 || twice >= b.twice || rng() > 0.3 || to === answer[answer.length - 2])) continue;
          // Slanted lines never cross.
          if (dx && dy && find(y * b.cols + nx, ny * b.cols + x)) continue;
          next.push(to);
          // Favour dots already in use, for a figure with more to get wrong.
          if (edges.some((q) => q.a === to || q.b === to)) next.push(to);
        }
      if (!next.length) break;
      const to = pick(rng, next);
      const e = find(at, to);
      if (e) {
        e.times = 2;
        twice++;
      } else edges.push({ a: at, b: to, times: 1, oneWay: false });
      answer.push(to);
      at = to;
    }
    if (answer.length <= b.length || answer[0] === at) continue;
    if (twice < Math.min(1, b.twice)) continue;
    for (const e of edges) if (e.times === 1 && rng() < b.oneWay) e.oneWay = true;
    if (b.oneWay && !edges.some((e) => e.oneWay)) continue;
    return { cols: b.cols, rows: b.rows, edges, answer };
  }
}

export const starsFor = (lifts: number) => (lifts === 0 ? 3 : lifts < 3 ? 2 : 1);
