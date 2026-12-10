import type { Direction } from '../shared/contract';
import type { Difficulty } from '../shared/difficulty';

export interface Cell {
  x: number;
  y: number;
}

export interface SnakeState {
  cols: number;
  rows: number;
  snake: Cell[]; // head first
  dir: Direction;
  queue: Direction[];
  food: Cell;
  score: number;
  alive: boolean;
  grow: number;
  /** Easy mode: leaving one edge re-enters from the opposite edge. */
  wrap: boolean;
  /** Wall cells (y * cols + x); empty in Classic. */
  walls: Set<number>;
  /** A short-lived bonus: gold scores big, berry slows time. */
  bonus: { x: number; y: number; kind: 'gold' | 'berry'; life: number } | null;
  eaten: number;
  /** Quick eats build a multiplier (×1–×3); it fades if you dawdle. */
  combo: number;
  comboT: number;
  /** Seconds of slow motion left from a berry. */
  slow: number;
  /** The apple count that last spawned a bonus, so each fifth apple spawns just one. */
  bonusFor?: number;
}

export type StepEvent = 'moved' | 'ate' | 'bonus' | 'died' | 'won';

const VEC: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const POINTS_PER_FOOD = 10;

export function createSnakeState(cols: number, rows: number, rng: () => number, wrap = false): SnakeState {
  const cy = Math.floor(rows / 2);
  const cx = Math.floor(cols / 2);
  const snake = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ];
  const state: SnakeState = {
    cols,
    rows,
    snake,
    dir: 'right',
    queue: [],
    food: { x: 0, y: 0 },
    score: 0,
    alive: true,
    grow: 0,
    wrap,
    walls: new Set(),
    bonus: null,
    eaten: 0,
    combo: 1,
    comboT: 0,
    slow: 0,
  };
  state.food = placeFood(state, rng) ?? { x: 0, y: 0 };
  return state;
}

/** Queue a turn. Ignores reversals and duplicate turns; buffers up to 2 turns. */
export function queueDirection(state: SnakeState, dir: Direction): void {
  const last = state.queue[state.queue.length - 1] ?? state.dir;
  if (dir === last || dir === OPPOSITE[last] || state.queue.length >= 2) return;
  state.queue.push(dir);
}

export function placeFood(state: SnakeState, rng: () => number): Cell | null {
  const occupied = new Set([...state.walls, ...state.snake.map((c) => c.y * state.cols + c.x)]);
  if (state.bonus) occupied.add(state.bonus.y * state.cols + state.bonus.x);
  const free = state.cols * state.rows - occupied.size;
  if (free <= 0) return null;
  let n = Math.floor(rng() * free);
  for (let i = 0; i < state.cols * state.rows; i++) {
    if (occupied.has(i)) continue;
    if (n-- === 0) return { x: i % state.cols, y: Math.floor(i / state.cols) };
  }
  return null;
}

/** Advance one tick. Mutates and returns what happened. */
export function stepSnake(state: SnakeState, rng: () => number): StepEvent {
  if (!state.alive) return 'died';
  const next = state.queue.shift();
  if (next) state.dir = next;
  const head = state.snake[0]!;
  const v = VEC[state.dir];
  const nh = { x: head.x + v.x, y: head.y + v.y };
  if (state.wrap) {
    nh.x = (nh.x + state.cols) % state.cols;
    nh.y = (nh.y + state.rows) % state.rows;
  }

  if (nh.x < 0 || nh.y < 0 || nh.x >= state.cols || nh.y >= state.rows) {
    state.alive = false;
    return 'died';
  }
  // The tail cell frees up this tick unless we are growing.
  const body = state.grow > 0 ? state.snake : state.snake.slice(0, -1);
  if (state.walls.has(nh.y * state.cols + nh.x) || body.some((c) => c.x === nh.x && c.y === nh.y)) {
    state.alive = false;
    return 'died';
  }

  state.snake.unshift(nh);
  if (state.grow > 0) state.grow--;
  else state.snake.pop();

  const b = state.bonus;
  if (b && nh.x === b.x && nh.y === b.y) {
    state.bonus = null;
    if (b.kind === 'gold') {
      state.score += POINTS_PER_FOOD * 5;
      state.grow += 2;
    } else state.slow = 5;
    return 'bonus';
  }
  if (nh.x === state.food.x && nh.y === state.food.y) {
    state.combo = state.comboT > 0 ? Math.min(3, state.combo + 1) : 1;
    state.score += POINTS_PER_FOOD * state.combo;
    state.eaten++;
    state.comboT = 3;
    state.grow += 1;
    const food = placeFood(state, rng);
    if (!food) {
      state.alive = false;
      return 'won';
    }
    state.food = food;
    return 'ate';
  }
  return 'moved';
}

const PACE: Record<Difficulty, { start: number; perFood: number; max: number }> = {
  easy: { start: 5, perFood: 0.15, max: 10 },
  normal: { start: 7, perFood: 0.25, max: 16 },
  hard: { start: 10, perFood: 0.3, max: 19 },
};

/** Moves per second: starts gentle, speeds up as the snake eats. */
export function ticksPerSecond(score: number, difficulty: Difficulty = 'normal'): number {
  const p = PACE[difficulty];
  return Math.min(p.max, p.start + (score / POINTS_PER_FOOD) * p.perFood);
}

/** Run the clocks that tick in real time: the combo window, slow motion and the bonus's life. */
export function tickClocks(state: SnakeState, dt: number, rng: () => number, bonuses: boolean): void {
  state.comboT = Math.max(0, state.comboT - dt);
  if (state.comboT === 0) state.combo = 1;
  state.slow = Math.max(0, state.slow - dt);
  if (state.bonus) {
    state.bonus.life -= dt;
    if (state.bonus.life <= 0) state.bonus = null;
  } else if (bonuses && state.eaten > 0 && state.eaten % 5 === 0 && !state.bonusFor) {
    const at = placeFood(state, rng);
    if (at) state.bonus = { ...at, kind: rng() < 0.65 ? 'gold' : 'berry', life: 6 };
    state.bonusFor = state.eaten;
  }
  if (state.bonusFor && state.eaten % 5 !== 0) state.bonusFor = 0;
}

// ---------------------------------------------------------------- Journey

export const STAGES = 20;
export interface Stage {
  walls: Set<number>;
  target: number;
  speed: number;
  par: number;
}

/** Twenty walled gardens on a 20×20 board, built from simple pieces and getting tighter and faster. */
export function stageOf(i: number, cols = 20, rows = 20): Stage {
  const w = new Set<number>();
  const put = (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < cols && y < rows) w.add(y * cols + x);
  };
  const hbar = (x0: number, x1: number, y: number) => {
    for (let x = x0; x <= x1; x++) put(x, y);
  };
  const vbar = (x: number, y0: number, y1: number) => {
    for (let y = y0; y <= y1; y++) put(x, y);
  };
  const pieces: (() => void)[] = [
    () => {},
    () => {
      for (const [x, y, dx, dy] of [
        [2, 2, 1, 1],
        [17, 2, -1, 1],
        [2, 17, 1, -1],
        [17, 17, -1, -1],
      ] as const) {
        for (let k = 0; k < 4; k++) put(x + dx * k, y);
        for (let k = 1; k < 4; k++) put(x, y + dy * k);
      }
    },
    () => {
      hbar(4, 8, 9);
      hbar(11, 15, 9);
      vbar(9, 3, 7);
      vbar(9, 11, 15);
    },
    () => {
      hbar(3, 16, 5);
      hbar(3, 16, 14);
    },
    () => {
      for (let y = 3; y < rows - 2; y += 4) for (let x = 3; x < cols - 2; x += 4) put(x, y);
    },
    () => {
      hbar(0, 7, 0);
      hbar(12, 19, 0);
      hbar(0, 7, 19);
      hbar(12, 19, 19);
      vbar(0, 0, 7);
      vbar(0, 12, 19);
      vbar(19, 0, 7);
      vbar(19, 12, 19);
    },
    () => {
      hbar(7, 12, 7);
      hbar(7, 12, 12);
      vbar(7, 7, 9);
      vbar(12, 10, 12);
    },
    () => {
      for (let k = 0; k < 5; k++) {
        put(3 + k * 3, 3 + k * 3);
        put(4 + k * 3, 3 + k * 3);
      }
    },
    () => {
      vbar(5, 0, 12);
      vbar(10, 7, 19);
      vbar(15, 0, 12);
    },
    () => {
      hbar(5, 14, 4);
      hbar(5, 14, 15);
      vbar(4, 5, 8);
      vbar(4, 11, 14);
      vbar(15, 5, 8);
      vbar(15, 11, 14);
    },
  ];
  const runway = () => {
    // Keep a clear runway for the start, along row 17 from x = 1 to 9.
    for (let x = 1; x <= 9; x++) w.delete(17 * cols + x);
  };
  pieces[i % 10]!();
  if (i >= 10) {
    const before = new Set(w);
    pieces[(i * 3 + 1) % 10]!();
    runway();
    if (!connected(w, cols, rows, 17 * cols + 5)) {
      // The second piece would seal off part of the garden: leave it out.
      w.clear();
      for (const c of before) w.add(c);
    }
  }
  runway();
  const target = 8 + Math.floor(i * 0.9);
  return { walls: w, target, speed: 7 + Math.min(8, i * 0.4), par: Math.round(target * 3.2 + 4) };
}

/** Can every open cell be reached from the start cell? */
export function connected(walls: Set<number>, cols: number, rows: number, from: number): boolean {
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) {
    const c = todo.pop()!;
    const x = c % cols;
    const y = Math.floor(c / cols);
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const) {
      const n = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || walls.has(n) || seen.has(n)) continue;
      seen.add(n);
      todo.push(n);
    }
  }
  return seen.size === cols * rows - walls.size;
}

export function createStageState(i: number, rng: () => number, cols = 20, rows = 20): SnakeState {
  const st = createSnakeState(cols, rows, rng);
  st.walls = stageOf(i, cols, rows).walls;
  st.snake = [
    { x: 5, y: 17 },
    { x: 4, y: 17 },
    { x: 3, y: 17 },
  ];
  st.food = placeFood(st, rng) ?? { x: 0, y: 0 };
  return st;
}

export const starsFor = (secs: number, par: number) => (secs <= par ? 3 : secs <= par * 1.5 ? 2 : 1);
