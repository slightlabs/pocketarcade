import { randomLatin, solveLatin } from '../shared/iq/latin';
import { pick, shuffle } from '../shared/iq/rules';

/**
 * Cagework: a Latin square cut into cages. Each cage's numbers make its target with one sign.
 */
export type Op = '+' | '−' | '×' | '÷';
export interface Cage {
  cells: number[];
  target: number;
  /** Null for a single square. */
  op: Op | null;
  /** The sign is not shown. */
  hidden: boolean;
}
export interface Puzzle {
  n: number;
  cages: Cage[];
  answer: number[];
}

export function result(op: Op, v: number[]): number {
  const s = [...v].sort((a, b) => b - a);
  if (op === '+') return v.reduce((a, b) => a + b, 0);
  if (op === '×') return v.reduce((a, b) => a * b, 1);
  if (op === '−') return s[0]! - s[1]!;
  return s[0]! / s[1]!;
}
const opsFor = (v: number[]): Op[] => (v.length === 2 ? ['+', '−', '×', ...(result('÷', v) % 1 === 0 ? (['÷'] as Op[]) : [])] : ['+', '×']);
/** Does a full cage make its target? With the sign hidden, any sign will do. */
export function makes(c: Cage, v: number[]): boolean {
  if (!c.op) return v[0] === c.target;
  return (c.hidden ? opsFor(v) : [c.op]).some((op) => result(op, v) === c.target);
}
/** Could a part-filled cage (0 = empty) still work out? */
function could(c: Cage, v: number[], n: number): boolean {
  const gaps = v.filter((x) => !x).length;
  if (!gaps) return makes(c, v);
  const sum = v.reduce((a, b) => a + b, 0);
  const prod = v.reduce((a, b) => a * (b || 1), 1);
  const plus = sum + gaps <= c.target && sum + gaps * n >= c.target;
  const times = c.target % prod === 0 && prod * n ** gaps >= c.target;
  if (c.hidden) return v.length === 2 || plus || times;
  return c.op === '+' ? plus : c.op === '×' ? times : true;
}

export function solve(p: Pick<Puzzle, 'n' | 'cages'>, budget?: number): number[][] | null {
  const cageOf: Cage[] = [];
  for (const c of p.cages) for (const i of c.cells) cageOf[i] = c;
  // Single squares are given.
  const start = new Array<number>(p.n * p.n).fill(0);
  for (const c of p.cages) if (!c.op) start[c.cells[0]!] = c.target;
  return solveLatin(p.n, start, (g, i) => could(cageOf[i]!, cageOf[i]!.cells.map((q) => g[q]!), p.n), budget);
}

export interface Band {
  n: number;
  ops: Op[];
  /** Largest cage. */
  big: number;
  hidden: boolean;
}
export function bandFor(level: number): Band {
  if (level < 3) return { n: 3, ops: ['+'], big: 2, hidden: false };
  if (level < 6) return { n: 3, ops: ['+', '−'], big: 3, hidden: false };
  if (level < 11) return { n: 4, ops: ['+', '−'], big: 3, hidden: false };
  if (level < 15) return { n: 4, ops: ['+', '−', '×', '÷'], big: 3, hidden: false };
  if (level < 18) return { n: 4, ops: ['+', '−', '×', '÷'], big: 3, hidden: true };
  if (level < 23) return { n: 5, ops: ['+', '−', '×', '÷'], big: 3, hidden: false };
  if (level < 26) return { n: 5, ops: ['+', '−', '×', '÷'], big: 3, hidden: true };
  return { n: 6, ops: ['+', '−', '×', '÷'], big: 4, hidden: false };
}

const beside = (n: number, i: number) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((q) => q >= 0 && q < n * n);

function cage(rng: () => number, cells: number[], answer: number[], b: Band): Cage {
  const v = cells.map((i) => answer[i]!);
  if (v.length === 1) return { cells, target: v[0]!, op: null, hidden: false };
  const ok = opsFor(v).filter((o) => b.ops.includes(o));
  // Prefer division and subtraction when they fit: they come up least.
  const op = ok.includes('÷') && rng() < 0.7 ? '÷' : pick(rng, ok.length ? ok : (['+'] as Op[]));
  return { cells, target: result(op, v), op, hidden: b.hidden };
}

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const { n } = b;
  for (let tries = 0; ; tries++) {
    const answer = randomLatin(rng, n);
    const free = new Set(answer.map((_, i) => i));
    let groups: number[][] = [];
    for (const i of shuffle(rng, [...free])) {
      if (!free.has(i)) continue;
      free.delete(i);
      const cells = [i];
      const size = Math.min(b.big, 2 + Math.floor(rng() * (b.big - 1)));
      while (cells.length < size) {
        const next = cells.flatMap((c) => beside(n, c)).filter((q) => free.has(q));
        if (!next.length) break;
        const q = pick(rng, next);
        free.delete(q);
        cells.push(q);
      }
      groups.push(cells.sort((x, y) => x - y));
    }
    if (groups.filter((g) => g.length === 1).length > n) continue;
    let cages = groups.map((g) => cage(rng, g, answer, b));
    // Where two answers are possible, give one of the squares they differ on, until only one is left.
    for (let t = 0; t < 4; t++) {
      const two = solve({ n, cages }, 12_000);
      // Too many given squares would be dull.
      if (cages.filter((c) => !c.op).length > n - 1 && tries < 60) break;
      if (two?.length === 1) return { n, cages, answer };
      if (!two) break;
      const at = two[0]!.findIndex((v, i) => v !== two[1]![i]);
      groups = groups.flatMap((g) => (g.includes(at) && g.length > 1 ? [[at], ...split(n, g.filter((q) => q !== at))] : [g]));
      cages = groups.map((g) => cages.find((c) => c.cells.join() === g.join()) ?? cage(rng, g, answer, b));
    }
  }
}
/** A cage with a square taken out may fall into pieces. */
function split(n: number, cells: number[]): number[][] {
  const left = new Set(cells);
  const out: number[][] = [];
  while (left.size) {
    const [first] = left;
    left.delete(first!);
    const group = [first!];
    for (let k = 0; k < group.length; k++)
      for (const q of beside(n, group[k]!))
        if (left.delete(q)) group.push(q);
    out.push(group.sort((a, b) => a - b));
  }
  return out;
}
