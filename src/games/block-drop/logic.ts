/**
 * Block Drop rules (Tetris-style falling-block game).
 *
 * - A 10×20 well. Seven tetrominoes (I O T S Z J L) arrive in shuffled
 *   7-bags. Move, rotate, soft drop and hard drop them onto the stack.
 * - Completed rows flash, then clear and the stack falls. Scoring follows
 *   the classic guide: 100 / 300 / 500 / 800 × level for 1–4 rows, plus
 *   1 point per soft-dropped cell and 2 per hard-dropped cell.
 * - The level rises every 10 lines and speeds the fall up. The run ends
 *   when a new piece can't spawn. Each piece may be held once per drop.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 10;
export const ROWS = 20;
export const TYPES = 7;

export const LINE_POINTS = [0, 100, 300, 500, 800] as const;
export const SOFT_POINT = 1;
export const HARD_POINT = 2;
/** Rows cleared per level. */
export const LINES_PER_LEVEL = 10;
/** How long a grounded piece waits before it locks (seconds, applied by the game). */
export const LOCK_DELAY = 0.5;

/** Spawn cells per piece type, in rotation 0. */
const BASE: [number, number][][] = [
  // I
  [
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
  ],
  // O
  [
    [1, 0],
    [2, 0],
    [1, 1],
    [2, 1],
  ],
  // T
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  // S
  [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ],
  // Z
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  // J
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  // L
  [
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ],
];

const normalize = (cells: [number, number][]): [number, number][] => {
  const mx = Math.min(...cells.map(([x]) => x));
  const my = Math.min(...cells.map(([, y]) => y));
  return cells
    .map(([x, y]) => [x - mx, y - my] as [number, number])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};

/** All four rotations of every piece, normalized to a top-left origin. */
export const ROTATIONS: [number, number][][][] = BASE.map((base) => {
  const rots: [number, number][][] = [];
  let cells = base;
  for (let r = 0; r < 4; r++) {
    rots.push(normalize(cells));
    cells = cells.map(([x, y]) => [-y, x] as [number, number]);
  }
  return rots;
});

/** Wall-kick offsets tried in order when rotating. */
const KICKS: [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [-2, 0],
  [2, 0],
];

export interface Active {
  type: number;
  rot: number;
  x: number;
  y: number;
}

export interface TetrisState {
  /** 0 = empty, otherwise piece type + 1 (1..7). */
  board: number[];
  active: Active | null;
  /** Upcoming piece types, front first. */
  queue: number[];
  /** Held piece type, or null. */
  hold: number | null;
  /** Whether the active piece may still be held this drop. */
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  over: boolean;
  /** Rows flashing before they clear; gravity pauses until resolveClear. */
  clearing: number[] | null;
  /** Soft drop held (or latched by a tap until the piece locks). */
  soft: boolean;
  rng: () => number;
  difficulty: Difficulty;
}

export const cellsOf = (a: Active): [number, number][] => ROTATIONS[a.type]![a.rot]!;

export function levelFor(lines: number): number {
  return 1 + Math.floor(lines / LINES_PER_LEVEL);
}

/** Seconds between gravity steps at a level; lower is faster. */
export function gravityInterval(level: number, difficulty: Difficulty): number {
  const t = GRAVITY[difficulty];
  return Math.max(t.min, t.base * Math.pow(t.factor, level - 1));
}

const GRAVITY: Record<Difficulty, { base: number; factor: number; min: number }> = {
  easy: { base: 1.0, factor: 0.85, min: 0.14 },
  normal: { base: 0.75, factor: 0.86, min: 0.09 },
  hard: { base: 0.55, factor: 0.88, min: 0.05 },
};

const bag = (rng: () => number): number[] => {
  const b = [0, 1, 2, 3, 4, 5, 6];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
};

/** Would cells of this piece overlap walls, the floor or the stack? */
export function collides(board: number[], type: number, rot: number, x: number, y: number): boolean {
  for (const [cx, cy] of ROTATIONS[type]![rot]!) {
    const px = x + cx;
    const py = y + cy;
    if (px < 0 || px >= COLS || py >= ROWS) return true;
    if (py >= 0 && board[py * COLS + px] !== 0) return true;
  }
  return false;
}

const collidesActive = (s: TetrisState, a: Active): boolean => collides(s.board, a.type, a.rot, a.x, a.y);

function nextFromQueue(s: TetrisState): void {
  const type = s.queue.shift()!;
  if (s.queue.length < TYPES) s.queue.push(...bag(s.rng));
  s.active = { type, rot: 0, x: 3, y: 0 };
  s.canHold = true;
  if (collidesActive(s, s.active)) {
    s.over = true;
    s.active = null;
  }
}

export function createState(rng: () => number, difficulty: Difficulty = 'normal'): TetrisState {
  const s: TetrisState = {
    board: new Array<number>(COLS * ROWS).fill(0),
    active: null,
    queue: [],
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    over: false,
    clearing: null,
    soft: false,
    rng,
    difficulty,
  };
  s.queue.push(...bag(rng), ...bag(rng));
  nextFromQueue(s);
  return s;
}

export function move(s: TetrisState, dx: number): boolean {
  const a = s.active;
  if (!a || s.over || s.clearing) return false;
  const b = { ...a, x: a.x + dx };
  if (collidesActive(s, b)) return false;
  s.active = b;
  return true;
}

export function rotate(s: TetrisState, dir: 1 | -1): boolean {
  const a = s.active;
  if (!a || s.over || s.clearing) return false;
  const rot = (a.rot + dir + 4) % 4;
  for (const [kx, ky] of KICKS) {
    const b = { ...a, rot, x: a.x + kx, y: a.y + ky };
    if (!collidesActive(s, b)) {
      s.active = b;
      return true;
    }
  }
  return false;
}

/** True while the active piece can't descend another cell. */
export function onGround(s: TetrisState): boolean {
  const a = s.active;
  return !!a && !s.over && !s.clearing && collides(s.board, a.type, a.rot, a.x, a.y + 1);
}

/** Lowest resting y for the active piece (for the ghost). */
export function ghostY(s: TetrisState): number {
  const a = s.active;
  if (!a) return 0;
  let y = a.y;
  while (!collides(s.board, a.type, a.rot, a.x, y + 1)) y++;
  return y;
}

export interface LockResult {
  /** Rows that were full and are now flashing. */
  rows: number[];
  /** Points awarded for the clears (drops are added by the caller paths). */
  points: number;
}

/**
 * Merge the active piece into the board. Full rows start flashing
 * (state.clearing) instead of vanishing immediately; call resolveClear
 * once the flash has played to drop them and spawn the next piece.
 */
export function lockActive(s: TetrisState): LockResult {
  const a = s.active;
  const empty: LockResult = { rows: [], points: 0 };
  if (!a || s.over) return empty;

  for (const [cx, cy] of cellsOf(a)) {
    const px = a.x + cx;
    const py = a.y + cy;
    if (py >= 0) s.board[py * COLS + px] = a.type + 1;
  }
  s.active = null;
  s.canHold = true;
  s.soft = false;

  const rows: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    let full = true;
    for (let c = 0; c < COLS; c++) if (s.board[r * COLS + c] === 0) full = false;
    if (full) rows.push(r);
  }

  if (rows.length === 0) {
    nextFromQueue(s);
    return empty;
  }

  const points = LINE_POINTS[rows.length]! * s.level;
  s.score += points;
  s.lines += rows.length;
  s.level = levelFor(s.lines);
  s.clearing = rows;
  return { rows, points };
}

/** Remove the flashing rows, drop the stack and spawn the next piece. */
export function resolveClear(s: TetrisState): void {
  if (!s.clearing || s.over) return;
  const drop = new Set(s.clearing);
  const kept = s.board.filter((_, i) => !drop.has(Math.floor(i / COLS)));
  s.board = [...new Array<number>(drop.size * COLS).fill(0), ...kept];
  s.clearing = null;
  nextFromQueue(s);
}

/** One gravity step down. Returns 'moved', or 'locked' when it lands. */
export function stepDown(s: TetrisState): 'moved' | 'locked' | 'done' {
  const a = s.active;
  if (!a || s.over) return 'done';
  if (s.clearing) return 'done';
  if (!collides(s.board, a.type, a.rot, a.x, a.y + 1)) {
    s.active = { ...a, y: a.y + 1 };
    return 'moved';
  }
  lockActive(s);
  return 'locked';
}

/** Soft-drop one cell; awards the point only when it moves. */
export function softStep(s: TetrisState): 'moved' | 'locked' | 'done' {
  const a = s.active;
  if (!a || s.over || s.clearing) return 'done';
  if (!collides(s.board, a.type, a.rot, a.x, a.y + 1)) {
    s.active = { ...a, y: a.y + 1 };
    s.score += SOFT_POINT;
    return 'moved';
  }
  lockActive(s);
  return 'locked';
}

/** Drop to the ghost position and lock. Returns cells travelled and the clear result. */
export function hardDrop(s: TetrisState): { dist: number; result: LockResult } {
  const a = s.active;
  const empty: LockResult = { rows: [], points: 0 };
  if (!a || s.over || s.clearing) return { dist: 0, result: empty };
  const y = ghostY(s);
  const dist = y - a.y;
  s.score += dist * HARD_POINT;
  s.active = { ...a, y };
  return { dist, result: lockActive(s) };
}

/** Swap the active piece with the held one (once per drop). */
export function holdPiece(s: TetrisState): boolean {
  const a = s.active;
  if (!a || !s.canHold || s.over || s.clearing) return false;
  const cur = a.type;
  if (s.hold === null) {
    s.hold = cur;
    nextFromQueue(s);
    s.canHold = false; // the new piece can't be held until it locks
  } else {
    const t = s.hold;
    s.hold = cur;
    s.active = { type: t, rot: 0, x: 3, y: 0 };
    s.canHold = false;
    if (collidesActive(s, s.active)) {
      s.over = true;
      s.active = null;
    }
  }
  s.soft = false;
  return true;
}
