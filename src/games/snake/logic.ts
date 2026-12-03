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
}

export type StepEvent = 'moved' | 'ate' | 'died' | 'won';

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
  const occupied = new Set(state.snake.map((c) => c.y * state.cols + c.x));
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
  if (body.some((c) => c.x === nh.x && c.y === nh.y)) {
    state.alive = false;
    return 'died';
  }

  state.snake.unshift(nh);
  if (state.grow > 0) state.grow--;
  else state.snake.pop();

  if (nh.x === state.food.x && nh.y === state.food.y) {
    state.score += POINTS_PER_FOOD;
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
