/**
 * Glow Chain rules (original colour-chain puzzle).
 *
 * - Pairs of orbs fall into a 6×12 well. Move and rotate the pair; when it
 *   lands, each orb drops on its own to the lowest free cell in its column.
 * - Four or more orbs of one colour touching (up/down/left/right) pop. Orbs
 *   above fall into the gaps, and new groups pop again: a chain.
 * - Points: 10 per orb popped × the chain step squared (1, 4, 9, 16…), plus
 *   1 per row soft-dropped and 2 per row hard-dropped.
 * - The game ends when the entry cells are blocked.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 6;
export const ROWS = 12;
export const SPAWN_COL = 2;
export const POP_MIN = 4;
export const POINTS_PER_ORB = 10;
const LOCK_DELAY = 0.45;
const LOCK_RESETS = 12;
const SETTLE_PER_ROW = 0.035;
const POP_TIME = 0.38;
const ORBS_PER_LEVEL = 24;

export const TUNING: Record<Difficulty, { colors: number; interval: number }> = {
  easy: { colors: 4, interval: 1.0 },
  normal: { colors: 4, interval: 0.72 },
  hard: { colors: 5, interval: 0.55 },
};

/** Satellite offset from the pivot for each rotation (0 = above, clockwise). */
export const ROT: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export type Board = number[]; // row-major, 0 = empty, 1..5 = colour

export interface Pair {
  col: number;
  row: number;
  rot: number;
  a: number; // pivot colour
  b: number; // satellite colour
}

export interface Fall {
  col: number;
  from: number;
  to: number;
  color: number;
}

export type Phase = 'drop' | 'settle' | 'pop' | 'over';

export interface ChainState {
  board: Board;
  pair: Pair | null;
  next: [number, number];
  phase: Phase;
  phaseT: number;
  falls: Fall[];
  popping: number[];
  chain: number;
  bestChain: number;
  popped: number;
  level: number;
  score: number;
  dropT: number;
  lockT: number;
  lockResets: number;
  soft: boolean;
  difficulty: Difficulty;
  rng: () => number;
  /** Last chain step that scored, for the "Chain ×n" popup. */
  lastChainShown: number;
}

export type ChainEvent = 'move' | 'rotate' | 'land' | 'pop' | 'chain' | 'level' | 'over';

export const idx = (c: number, r: number) => r * COLS + c;
const inside = (c: number, r: number) => c >= 0 && c < COLS && r >= 0 && r < ROWS;

export function satellite(p: Pair): [number, number] {
  const [dc, dr] = ROT[p.rot]!;
  return [p.col + dc, p.row + dr];
}

/** Can the pair sit here? The satellite may poke above the top while spawning. */
export function fits(board: Board, p: Pair): boolean {
  const [sc, sr] = satellite(p);
  const free = (c: number, r: number, allowAbove: boolean) =>
    c >= 0 && c < COLS && r < ROWS && (r < 0 ? allowAbove : board[idx(c, r)] === 0);
  return free(p.col, p.row, false) && free(sc, sr, true);
}

const randomPair = (s: Pick<ChainState, 'rng' | 'difficulty'>): [number, number] => {
  const n = TUNING[s.difficulty].colors;
  return [1 + Math.floor(s.rng() * n), 1 + Math.floor(s.rng() * n)];
};

export const dropInterval = (s: Pick<ChainState, 'level' | 'difficulty'>): number =>
  Math.max(0.12, TUNING[s.difficulty].interval * Math.pow(0.86, s.level - 1));

function spawn(s: ChainState, events: ChainEvent[]): void {
  const [a, b] = s.next;
  s.next = randomPair(s);
  const p: Pair = { col: SPAWN_COL, row: 0, rot: 0, a, b };
  s.chain = 0;
  s.lastChainShown = 0;
  if (!fits(s.board, p)) {
    s.pair = null;
    s.phase = 'over';
    events.push('over');
    return;
  }
  s.pair = p;
  s.phase = 'drop';
  s.dropT = 0;
  s.lockT = 0;
  s.lockResets = 0;
}

export function createChainState(rng: () => number, difficulty: Difficulty = 'normal'): ChainState {
  const s = {
    board: new Array<number>(COLS * ROWS).fill(0),
    pair: null,
    phase: 'drop',
    phaseT: 0,
    falls: [],
    popping: [],
    chain: 0,
    bestChain: 0,
    popped: 0,
    level: 1,
    score: 0,
    dropT: 0,
    lockT: 0,
    lockResets: 0,
    soft: false,
    difficulty,
    rng,
    lastChainShown: 0,
  } as unknown as ChainState;
  s.next = randomPair(s);
  spawn(s, []);
  return s;
}

// ---------------------------------------------------------------- controls

function nudgeLock(s: ChainState): void {
  if (s.lockT > 0 && s.lockResets < LOCK_RESETS) {
    s.lockT = 0;
    s.lockResets++;
  }
}

export function move(s: ChainState, dc: number): boolean {
  const p = s.pair;
  if (s.phase !== 'drop' || !p) return false;
  const q = { ...p, col: p.col + dc };
  if (!fits(s.board, q)) return false;
  s.pair = q;
  nudgeLock(s);
  return true;
}

/** Rotate clockwise (dir 1) or counter-clockwise (-1), with simple kicks. */
export function rotate(s: ChainState, dir: 1 | -1 = 1): boolean {
  const p = s.pair;
  if (s.phase !== 'drop' || !p) return false;
  const rot = (p.rot + dir + 4) % 4;
  const [dc, dr] = ROT[rot]!;
  const tries: [number, number][] = [
    [0, 0],
    [-dc, -dr], // push away from the wall/stack the satellite hit
  ];
  for (const [kc, kr] of tries) {
    const q = { ...p, rot, col: p.col + kc, row: p.row + kr };
    if (fits(s.board, q)) {
      s.pair = q;
      nudgeLock(s);
      return true;
    }
  }
  // Boxed in on both sides: swap the colours instead (a half turn).
  if (dc !== 0) {
    s.pair = { ...p, a: p.b, b: p.a };
    return true;
  }
  return false;
}

const canFall = (s: ChainState) => !!s.pair && fits(s.board, { ...s.pair, row: s.pair.row + 1 });

export function hardDrop(s: ChainState, events: ChainEvent[] = []): number {
  if (s.phase !== 'drop' || !s.pair) return 0;
  let rows = 0;
  while (canFall(s)) {
    s.pair.row++;
    rows++;
  }
  s.score += rows * 2;
  lock(s, events);
  return rows;
}

// ---------------------------------------------------------------- resolution

/** Compact each column downwards. Returns the moves for animation. */
export function applyGravity(board: Board): Fall[] {
  const falls: Fall[] = [];
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const v = board[idx(c, r)]!;
      if (!v) continue;
      if (r !== write) {
        board[idx(c, write)] = v;
        board[idx(c, r)] = 0;
        falls.push({ col: c, from: r, to: write, color: v });
      }
      write--;
    }
  }
  return falls;
}

/** Cells in groups of POP_MIN or more same-coloured orbs. */
export function findPops(board: Board): number[] {
  const seen = new Uint8Array(board.length);
  const out: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (!board[i] || seen[i]) continue;
    const color = board[i];
    const group: number[] = [];
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!;
      group.push(j);
      const c = j % COLS;
      const r = Math.floor(j / COLS);
      for (const [nc, nr] of [
        [c + 1, r],
        [c - 1, r],
        [c, r + 1],
        [c, r - 1],
      ] as const) {
        if (!inside(nc, nr)) continue;
        const k = idx(nc, nr);
        if (!seen[k] && board[k] === color) {
          seen[k] = 1;
          stack.push(k);
        }
      }
    }
    if (group.length >= POP_MIN) out.push(...group);
  }
  return out;
}

/** Where each orb of the pair would end up (for the landing ghost). */
export function ghost(s: ChainState): { col: number; row: number; color: number }[] {
  const p = s.pair;
  if (!p) return [];
  let row = p.row;
  while (fits(s.board, { ...p, row: row + 1 })) row++;
  const landed = { ...p, row };
  const [sc, sr] = satellite(landed);
  const orbs = [
    { col: p.col, row, color: p.a },
    { col: sc, row: sr, color: p.b },
  ];
  // Then each drops to the floor of its own column.
  const heights = new Map<number, number>();
  const floor = (c: number) => {
    if (heights.has(c)) return heights.get(c)!;
    let r = ROWS - 1;
    while (r >= 0 && s.board[idx(c, r)]) r--;
    return r;
  };
  return orbs
    .sort((x, y) => y.row - x.row)
    .map((o) => {
      const r = floor(o.col);
      heights.set(o.col, r - 1);
      return { col: o.col, row: r, color: o.color };
    });
}

function lock(s: ChainState, events: ChainEvent[]): void {
  const p = s.pair!;
  const [sc, sr] = satellite(p);
  s.board[idx(p.col, p.row)] = p.a;
  if (sr >= 0) s.board[idx(sc, sr)] = p.b;
  s.pair = null;
  events.push('land');
  startSettle(s);
}

function startSettle(s: ChainState): void {
  s.falls = applyGravity(s.board);
  s.phase = 'settle';
  s.phaseT = 0;
}

const settleTime = (s: ChainState) =>
  s.falls.length ? 0.06 + Math.max(...s.falls.map((f) => f.to - f.from)) * SETTLE_PER_ROW : 0;

export function stepChain(s: ChainState, dt: number): ChainEvent[] {
  const events: ChainEvent[] = [];
  if (s.phase === 'over') return events;
  s.phaseT += dt;

  if (s.phase === 'drop') {
    // Soft drop: about 20 rows a second (never slower than normal falling).
    const interval = s.soft ? Math.min(dropInterval(s), 0.05) : dropInterval(s);
    if (canFall(s)) {
      s.lockT = 0;
      s.dropT += dt;
      while (s.dropT >= interval && canFall(s)) {
        s.dropT -= interval;
        s.pair!.row++;
        if (s.soft) s.score += 1;
      }
    } else {
      s.lockT += dt;
      if (s.lockT >= (s.soft ? LOCK_DELAY / 3 : LOCK_DELAY)) lock(s, events);
    }
    return events;
  }

  if (s.phase === 'settle') {
    if (s.phaseT >= settleTime(s)) {
      s.falls = [];
      const pops = findPops(s.board);
      if (pops.length) {
        s.chain += 1;
        s.bestChain = Math.max(s.bestChain, s.chain);
        s.popping = pops;
        s.phase = 'pop';
        s.phaseT = 0;
        events.push(s.chain > 1 ? 'chain' : 'pop');
      } else {
        spawn(s, events);
      }
    }
    return events;
  }

  // phase === 'pop'
  if (s.phaseT >= POP_TIME) {
    for (const i of s.popping) s.board[i] = 0;
    s.score += s.popping.length * POINTS_PER_ORB * s.chain * s.chain;
    const before = s.level;
    s.popped += s.popping.length;
    s.level = 1 + Math.floor(s.popped / ORBS_PER_LEVEL);
    if (s.level > before) events.push('level');
    s.lastChainShown = s.chain;
    s.popping = [];
    startSettle(s);
  }
  return events;
}

export const POP_DURATION = POP_TIME;
