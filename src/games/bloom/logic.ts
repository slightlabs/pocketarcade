/**
 * Bloom rules: a territory game against the computer on a 7×7 garden.
 *
 * - Each round you plant one seed, then the computer plants one. Then the
 *   garden grows, all at once:
 *   - an empty cell blooms into a colour when at least 3 of its 8 neighbours
 *     have that colour and they outnumber the other colour;
 *   - a flower changes colour when at least 4 neighbours are the other colour
 *     and they outnumber its own colour by 2 or more.
 * - A few rocks never grow. When no empty soil is left, whoever has more of
 *   the garden wins.
 * - Pure and deterministic so it can be unit-tested and searched by the AI.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE = 7;
export const CELLS = SIZE * SIZE;
/** Cell values. */
export const EMPTY = 0;
export const YOU = 1;
export const CPU = 2;
export const ROCK = 3;
export type Cell = 0 | 1 | 2 | 3;
export type Player = 1 | 2;

export interface BloomState {
  board: Cell[];
  round: number;
  /** Cells that changed in the last growth, for animation: index → previous value. */
  changed: Map<number, Cell>;
  /** Seeds planted this round (before growth), for display. */
  planted: number[];
  history: { board: Cell[]; round: number }[];
  done: boolean;
  difficulty: Difficulty;
}

const NEIGHBOURS: number[][] = Array.from({ length: CELLS }, (_, i) => {
  const c = i % SIZE;
  const r = Math.floor(i / SIZE);
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dc && !dr) continue;
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nc < SIZE && nr >= 0 && nr < SIZE) out.push(nr * SIZE + nc);
    }
  return out;
});
export const neighbours = (i: number) => NEIGHBOURS[i]!;

export function createBloomState(rng: () => number, difficulty: Difficulty = 'normal'): BloomState {
  const board = new Array<Cell>(CELLS).fill(EMPTY);
  // Three rocks, placed point-symmetrically so neither side is favoured.
  const centre = (CELLS - 1) / 2;
  board[centre] = ROCK;
  for (let placed = 0; placed < 1; ) {
    const i = Math.floor(rng() * CELLS);
    if (i === centre || board[i] !== EMPTY) continue;
    board[i] = ROCK;
    board[CELLS - 1 - i] = ROCK;
    placed++;
  }
  return { board, round: 1, changed: new Map(), planted: [], history: [], done: false, difficulty };
}

/** The garden after one growth step (does not modify the input). */
export function grow(board: readonly Cell[]): Cell[] {
  const next = board.slice() as Cell[];
  for (let i = 0; i < CELLS; i++) {
    const v = board[i]!;
    if (v === ROCK) continue;
    let you = 0;
    let cpu = 0;
    for (const n of NEIGHBOURS[i]!) {
      if (board[n] === YOU) you++;
      else if (board[n] === CPU) cpu++;
    }
    if (v === EMPTY) {
      if (you >= 3 && you > cpu) next[i] = YOU;
      else if (cpu >= 3 && cpu > you) next[i] = CPU;
    } else if (v === YOU) {
      if (cpu >= 4 && cpu >= you + 2) next[i] = CPU;
    } else if (you >= 4 && you >= cpu + 2) next[i] = YOU;
  }
  return next;
}

export const count = (board: readonly Cell[], who: Cell) => board.reduce<number>((n, v) => n + (v === who ? 1 : 0), 0);
export const emptyCells = (board: readonly Cell[]) => board.flatMap((v, i) => (v === EMPTY ? [i] : []));

/** One full round: your seed, the computer's seed (if any soil is left), then growth. */
export function playRound(board: readonly Cell[], you: number, cpu: number | null): Cell[] {
  const b = board.slice() as Cell[];
  b[you] = YOU;
  if (cpu !== null) b[cpu] = CPU;
  return grow(b);
}

// ---------- computer player ----------

/** Board value from the computer's point of view. */
function evaluate(b: readonly Cell[]): number {
  let v = 0;
  for (let i = 0; i < CELLS; i++) {
    if (b[i] === CPU) v += 1;
    else if (b[i] === YOU) v -= 1;
  }
  return v;
}

/**
 * The computer's reply to your seed at `you`.
 * - easy: picks a good move most of the time, sometimes a random one;
 * - normal: the best move for this round's growth;
 * - hard: also looks one round ahead (your best reply, then its own).
 */
export function cpuMove(board: readonly Cell[], you: number, difficulty: Difficulty, rng: () => number): number | null {
  const withYou = board.slice() as Cell[];
  withYou[you] = YOU;
  const options = emptyCells(withYou);
  if (!options.length) return null;
  if (difficulty === 'easy' && rng() < 0.5) return options[Math.floor(rng() * options.length)]!;
  let best = options[0]!;
  let bestV = -Infinity;
  for (const m of options) {
    const b = withYou.slice() as Cell[];
    b[m] = CPU;
    const after = grow(b);
    let v = evaluate(after);
    if (difficulty === 'hard') v = v * 0.3 + lookahead(after) * 0.7;
    // Small tie-breakers: prefer cells next to its own flowers, and some variety.
    v += neighbours(m).filter((n) => withYou[n] === CPU).length * 0.01 + rng() * 0.001;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

/** Value after one more round, assuming you pick the reply that hurts the computer most. */
function lookahead(board: readonly Cell[]): number {
  const empties = emptyCells(board);
  if (!empties.length) return evaluate(board);
  // Only consider the most promising replies, to keep it quick.
  const yours = empties
    .map((m) => {
      const b = board.slice() as Cell[];
      b[m] = YOU;
      return { m, v: evaluate(grow(b)) };
    })
    .sort((a, b) => a.v - b.v)
    .slice(0, 8);
  let worst = Infinity;
  for (const { m } of yours) {
    const b = board.slice() as Cell[];
    b[m] = YOU;
    let bestReply = -Infinity;
    for (const r of emptyCells(b)) {
      const b2 = b.slice() as Cell[];
      b2[r] = CPU;
      bestReply = Math.max(bestReply, evaluate(grow(b2)));
    }
    if (bestReply === -Infinity) bestReply = evaluate(grow(b));
    worst = Math.min(worst, bestReply);
  }
  return worst;
}

// ---------- game flow ----------

/** Plant your seed, let the computer reply, then grow. Returns false if the move is illegal. */
export function plant(s: BloomState, i: number, rng: () => number): boolean {
  if (s.done || s.board[i] !== EMPTY) return false;
  s.history.push({ board: s.board.slice(), round: s.round });
  const cpu = cpuMove(s.board, i, s.difficulty, rng);
  const before = s.board;
  const seeded = s.board.slice() as Cell[];
  seeded[i] = YOU;
  if (cpu !== null) seeded[cpu] = CPU;
  s.planted = cpu === null ? [i] : [i, cpu];
  s.board = grow(seeded);
  s.changed = new Map();
  for (let k = 0; k < CELLS; k++) if (s.board[k] !== seeded[k]) s.changed.set(k, before[k]!);
  s.round++;
  if (!emptyCells(s.board).length) s.done = true;
  return true;
}

export function undo(s: BloomState): boolean {
  const last = s.history.pop();
  if (!last || s.done) return false;
  s.board = last.board;
  s.round = last.round;
  s.changed = new Map();
  s.planted = [];
  return true;
}

/** What growth would do if the computer planted nowhere: for the preview. */
export function preview(board: readonly Cell[], i: number): Cell[] {
  const b = board.slice() as Cell[];
  b[i] = YOU;
  return grow(b);
}

export const WIN_BONUS: Record<Difficulty, number> = { easy: 200, normal: 400, hard: 700 };

export function finalScore(s: BloomState): number {
  const you = count(s.board, YOU);
  const cpu = count(s.board, CPU);
  return you * 10 + (you > cpu ? WIN_BONUS[s.difficulty] + (you - cpu) * 20 : 0);
}
