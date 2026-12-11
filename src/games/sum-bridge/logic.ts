import { pick, shuffle } from '../shared/iq/rules';

/** Sum Bridge: nine squares in three rows, every row a sum, and sometimes every column as well. */
export type Op = '+' | '−' | '×' | '÷';
export interface Puzzle {
  cells: number[];
  /** The sign in each row. */
  rows: Op[];
  /** The sign in every column, if they are sums too. */
  col: Op | null;
  blanks: number[];
  /** Planks to lay: the missing numbers, and perhaps some spare. */
  tray: number[];
}
export const holds = (op: Op, a: number, b: number, c: number) => (op === '+' ? a + b === c : op === '−' ? a - b === c : op === '×' ? a * b === c : b > 0 && a === b * c);

/** Squares of every sum, with its sign. */
export function sums(p: Pick<Puzzle, 'rows' | 'col'>): { at: number[]; op: Op }[] {
  const out = p.rows.map((op, r) => ({ at: [0, 1, 2].map((c) => r * 3 + c), op }));
  if (p.col) for (let c = 0; c < 3; c++) out.push({ at: [c, 3 + c, 6 + c], op: p.col });
  return out;
}
export const broken = (p: Pick<Puzzle, 'rows' | 'col'>, cells: number[]) => sums(p).filter(({ at, op }) => !holds(op, cells[at[0]!]!, cells[at[1]!]!, cells[at[2]!]!));

export function makePuzzle(rng: () => number, level: number, i: number): Puzzle {
  const between = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  const top = level < 2 ? 10 : level < 10 ? 20 : level < 26 ? 40 : 100;
  const row = (op: Op): number[] => {
    if (op === '+' || op === '−') {
      const a = between(1, top - 2);
      const b = between(1, top - a);
      return op === '+' ? [a, b, a + b] : [a + b, a, b];
    }
    const a = between(2, 10);
    const b = pick(rng, level < 16 ? [2, 5, 10] : [2, 3, 4, 5, 10]);
    return op === '×' ? [a, b, a * b] : [a * b, b, a];
  };
  let rows: Op[];
  let col: Op | null = null;
  let cells: number[];
  const square = (level >= 6 && level < 14) || level >= 22;
  if (!square) {
    const bag: Op[] = level < 2 ? ['+'] : level < 6 ? ['+', '−'] : level < 17 ? ['×'] : level < 19 ? ['×', '÷'] : ['+', '−', '×', '÷'];
    rows = [0, 1, 2].map((k) => (k === 0 && level >= 17 ? '÷' : pick(rng, bag)));
    cells = rows.flatMap(row);
  } else if (level >= 22 && level < 26) {
    rows = ['×', '×', '×'];
    col = '×';
    const [a, b, d, e] = [between(1, 4), between(2, 5), between(2, 5), between(1, 4)];
    cells = [a, b, a * b, d, e, d * e, a * d, b * e, a * b * d * e];
  } else {
    const r: Op = level < 10 ? '+' : i % 2 ? '−' : '+';
    col = level < 10 ? '+' : level < 12 ? (r === '+' ? '−' : '+') : pick(rng, ['+', '−'] as const);
    const f = (op: Op, x: number, y: number) => (op === '+' ? x + y : x - y);
    for (;;) {
      const half = Math.ceil(top / (level < 10 ? 4 : 2));
      const [a, b, d, e] = [between(1, top - 2), between(1, half), between(1, half), between(1, half)];
      const c = f(r, a!, b!);
      const t = f(r, d!, e!);
      cells = [a!, b!, c, d!, e!, t, f(col, a!, d!), f(col, b!, e!), f(col, c, t)];
      if (cells.every((v) => v > 0 && v <= top)) break;
    }
    rows = [r, r, r];
  }
  const want = square ? 3 + Math.min(3, Math.floor((level % 8) / 2)) : level < 3 ? 3 : 4;
  // At most two missing from a row.
  const blanks: number[] = [];
  for (const c of shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8])) {
    const r = Math.floor(c / 3);
    if (blanks.length < want && blanks.filter((q) => Math.floor(q / 3) === r).length < 2) blanks.push(c);
  }
  const spare = level < 4 ? 0 : 8 - want > 2 ? 2 : 1;
  const tray = blanks.map((c) => cells[c]!);
  for (let k = 0; k < spare; k++) tray.push(Math.max(1, pick(rng, tray) + pick(rng, [-2, -1, 1, 2, 10])));
  return { cells, rows, col, blanks, tray: shuffle(rng, tray) };
}
