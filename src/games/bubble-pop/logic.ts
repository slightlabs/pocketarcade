/**
 * Bubble Pop rules (original bubble shooter).
 *
 * - Bubbles hang from the ceiling in a honeycomb: 10 per row, odd rows
 *   shifted half a bubble with 9. Aim and fire; shots bounce off the walls
 *   and stick where they touch.
 * - Three or more of one colour touching pop. Bubbles no longer connected to
 *   the ceiling fall.
 * - Every few shots that pop nothing, the ceiling drops a row. If bubbles
 *   reach the line at the bottom, the game ends. Clear the board for a bonus
 *   and a fresh, slightly harder board.
 * - Points: 10 per bubble popped, 20 per bubble dropped (doubled for 5+),
 *   and 500 × level for a clear.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const H = 620;
export const R = 18;
export const COLS = 10;
export const ROW_H = R * Math.sqrt(3);
export const DEATH_Y = H - 118;
export const SHOOTER = { x: W / 2, y: H - 64 };
export const SPEED = 900;
const SNAP_DIST = R * 2 * 0.86;

export const TUNING: Record<Difficulty, { colors: number; misses: number; rows: number }> = {
  easy: { colors: 4, misses: 8, rows: 5 },
  normal: { colors: 5, misses: 6, rows: 6 },
  hard: { colors: 6, misses: 5, rows: 7 },
};

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

export interface Faller {
  x: number;
  y: number;
  vy: number;
  vx: number;
  color: number;
}

export interface BubbleState {
  grid: number[][]; // [row][col], 0 = empty
  drop: number; // rows the ceiling has come down
  misses: number;
  current: number;
  next: number;
  shot: Shot | null;
  angle: number; // radians, 0 = right, PI/2 = straight up
  popping: { x: number; y: number; color: number; t: number }[];
  falling: Faller[];
  score: number;
  level: number;
  over: boolean;
  difficulty: Difficulty;
  rng: () => number;
}

export type BubbleEvent = 'bounce' | 'stick' | 'pop' | 'drop' | 'ceiling' | 'clear' | 'over';

export const rowLen = (r: number) => (r % 2 ? COLS - 1 : COLS);
export const ceilingY = (s: Pick<BubbleState, 'drop'>) => 6 + s.drop * ROW_H;
export const cellX = (r: number, c: number) => R + c * 2 * R + (r % 2 ? R : 0);
export const cellY = (s: Pick<BubbleState, 'drop'>, r: number) => ceilingY(s) + R + r * ROW_H;

export function neighbours(r: number, c: number): [number, number][] {
  const odd = r % 2 === 1;
  const out: [number, number][] = [
    [r, c - 1],
    [r, c + 1],
    [r - 1, odd ? c : c - 1],
    [r - 1, odd ? c + 1 : c],
    [r + 1, odd ? c : c - 1],
    [r + 1, odd ? c + 1 : c],
  ];
  return out.filter(([rr, cc]) => rr >= 0 && cc >= 0 && cc < rowLen(rr));
}

const get = (s: BubbleState, r: number, c: number) => s.grid[r]?.[c] ?? 0;

function colorsOnBoard(s: BubbleState): number[] {
  const set = new Set<number>();
  for (const row of s.grid) for (const v of row) if (v) set.add(v);
  return [...set];
}

function pickColor(s: BubbleState): number {
  const present = colorsOnBoard(s);
  const pool = present.length ? present : Array.from({ length: TUNING[s.difficulty].colors }, (_, i) => i + 1);
  return pool[Math.floor(s.rng() * pool.length)]!;
}

function fillBoard(s: BubbleState): void {
  const t = TUNING[s.difficulty];
  const rows = Math.min(t.rows + s.level - 1, 9);
  s.grid = [];
  for (let r = 0; r < rows; r++) {
    const row: number[] = [];
    for (let c = 0; c < rowLen(r); c++) {
      // Some runs of the same colour, so there's something to aim for.
      const left = row[c - 1];
      const up = s.grid[r - 1]?.[c];
      const roll = s.rng();
      row.push(left && roll < 0.3 ? left : up && roll < 0.5 ? up : 1 + Math.floor(s.rng() * t.colors));
    }
    s.grid.push(row);
  }
  s.drop = 0;
  s.misses = 0;
}

export function createBubbleState(rng: () => number, difficulty: Difficulty = 'normal'): BubbleState {
  const s: BubbleState = {
    grid: [],
    drop: 0,
    misses: 0,
    current: 1,
    next: 1,
    shot: null,
    angle: Math.PI / 2,
    popping: [],
    falling: [],
    score: 0,
    level: 1,
    over: false,
    difficulty,
    rng,
  };
  fillBoard(s);
  s.current = pickColor(s);
  s.next = pickColor(s);
  return s;
}

export const MIN_ANGLE = 0.14;
export const clampAngle = (a: number) => Math.min(Math.PI - MIN_ANGLE, Math.max(MIN_ANGLE, a));

export function aimAt(s: BubbleState, x: number, y: number): void {
  s.angle = clampAngle(Math.atan2(SHOOTER.y - y, x - SHOOTER.x));
}

export function fire(s: BubbleState): boolean {
  if (s.shot || s.over) return false;
  s.shot = { x: SHOOTER.x, y: SHOOTER.y, vx: Math.cos(s.angle) * SPEED, vy: -Math.sin(s.angle) * SPEED, color: s.current };
  s.current = s.next;
  s.next = pickColor(s);
  return true;
}

export function swap(s: BubbleState): void {
  if (s.over) return;
  [s.current, s.next] = [s.next, s.current];
}

/** Does a bubble at x,y touch the ceiling or any bubble? */
function touching(s: BubbleState, x: number, y: number): boolean {
  if (y - R <= ceilingY(s)) return true;
  for (let r = 0; r < s.grid.length; r++) {
    const cy = cellY(s, r);
    if (Math.abs(cy - y) > SNAP_DIST) continue;
    for (let c = 0; c < s.grid[r]!.length; c++) {
      if (s.grid[r]![c] && Math.hypot(cellX(r, c) - x, cy - y) < SNAP_DIST) return true;
    }
  }
  return false;
}

/** Path of a shot from the shooter at an angle, for the aiming guide. */
export function tracePath(s: BubbleState, angle: number, maxLen = 900): { x: number; y: number }[] {
  let x = SHOOTER.x;
  let y = SHOOTER.y;
  let vx = Math.cos(angle) * 6;
  const vy = -Math.sin(angle) * 6;
  const pts = [{ x, y }];
  for (let d = 0; d < maxLen; d += 6) {
    x += vx;
    y += vy;
    if (x < R || x > W - R) {
      x = x < R ? 2 * R - x : 2 * (W - R) - x;
      vx = -vx;
      pts.push({ x, y });
    }
    if (touching(s, x, y)) break;
  }
  pts.push({ x, y });
  return pts;
}

function nearestEmpty(s: BubbleState, x: number, y: number): [number, number] {
  const rGuess = Math.round((y - ceilingY(s) - R) / ROW_H);
  // Very rarely nothing nearby is free: then look at every row rather than overwrite a bubble.
  return (
    searchRows(s, x, y, Math.max(0, rGuess - 1), rGuess + 1) ?? searchRows(s, x, y, 0, s.grid.length) ?? [s.grid.length, 0]
  );
}

function searchRows(s: BubbleState, x: number, y: number, from: number, to: number): [number, number] | null {
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (let r = from; r <= to; r++) {
    for (let c = 0; c < rowLen(r); c++) {
      if (get(s, r, c)) continue;
      // Must hang from the ceiling or touch a bubble.
      if (r > 0 && !neighbours(r, c).some(([rr, cc]) => get(s, rr, cc))) continue;
      const d = Math.hypot(cellX(r, c) - x, cellY(s, r) - y);
      if (d < bestD) {
        bestD = d;
        best = [r, c];
      }
    }
  }
  return best;
}

function group(s: BubbleState, r: number, c: number): [number, number][] {
  const color = get(s, r, c);
  const seen = new Set([`${r},${c}`]);
  const out: [number, number][] = [[r, c]];
  for (let k = 0; k < out.length; k++) {
    for (const [rr, cc] of neighbours(out[k]![0], out[k]![1])) {
      const key = `${rr},${cc}`;
      if (!seen.has(key) && get(s, rr, cc) === color) {
        seen.add(key);
        out.push([rr, cc]);
      }
    }
  }
  return out;
}

/** Bubbles no longer connected to the top row. */
function floating(s: BubbleState): [number, number][] {
  const seen = new Set<string>();
  const stack: [number, number][] = [];
  s.grid[0]?.forEach((v, c) => v && stack.push([0, c]));
  stack.forEach(([r, c]) => seen.add(`${r},${c}`));
  while (stack.length) {
    const [r, c] = stack.pop()!;
    for (const [rr, cc] of neighbours(r, c)) {
      const key = `${rr},${cc}`;
      if (!seen.has(key) && get(s, rr, cc)) {
        seen.add(key);
        stack.push([rr, cc]);
      }
    }
  }
  const out: [number, number][] = [];
  s.grid.forEach((row, r) => row.forEach((v, c) => v && !seen.has(`${r},${c}`) && out.push([r, c])));
  return out;
}

const lowestY = (s: BubbleState) => {
  let y = 0;
  s.grid.forEach((row, r) => row.some(Boolean) && (y = Math.max(y, cellY(s, r) + R)));
  return y;
};

function stick(s: BubbleState, shot: Shot, events: BubbleEvent[]): void {
  const [r, c] = nearestEmpty(s, shot.x, shot.y);
  while (s.grid.length <= r) s.grid.push(new Array<number>(rowLen(s.grid.length)).fill(0));
  s.grid[r]![c] = shot.color;
  events.push('stick');
  const g = group(s, r, c);
  if (g.length >= 3) {
    for (const [rr, cc] of g) {
      s.popping.push({ x: cellX(rr, cc), y: cellY(s, rr), color: s.grid[rr]![cc]!, t: 0 });
      s.grid[rr]![cc] = 0;
    }
    s.score += g.length * 10;
    events.push('pop');
    const loose = floating(s);
    if (loose.length) {
      for (const [rr, cc] of loose) {
        s.falling.push({ x: cellX(rr, cc), y: cellY(s, rr), vx: (s.rng() - 0.5) * 120, vy: -60 - s.rng() * 120, color: s.grid[rr]![cc]! });
        s.grid[rr]![cc] = 0;
      }
      s.score += loose.length * 20 * (loose.length >= 5 ? 2 : 1);
      events.push('drop');
    }
    s.misses = 0;
  } else {
    s.misses++;
    if (s.misses >= TUNING[s.difficulty].misses) {
      s.misses = 0;
      s.drop++;
      events.push('ceiling');
    }
  }
  while (s.grid.length && !s.grid[s.grid.length - 1]!.some(Boolean)) s.grid.pop();
  if (!s.grid.length) {
    s.score += 500 * s.level;
    s.level++;
    events.push('clear');
    fillBoard(s);
  }
  // Keep the bubbles in hand to colours still on the board.
  const present = colorsOnBoard(s);
  if (!present.includes(s.current)) s.current = pickColor(s);
  if (!present.includes(s.next)) s.next = pickColor(s);
  if (lowestY(s) > DEATH_Y) {
    s.over = true;
    events.push('over');
  }
}

export function stepBubble(s: BubbleState, dt: number): BubbleEvent[] {
  const events: BubbleEvent[] = [];
  for (const p of s.popping) p.t += dt;
  s.popping = s.popping.filter((p) => p.t < 0.3);
  for (const f of s.falling) {
    f.vy += 1400 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
  }
  s.falling = s.falling.filter((f) => f.y < H + R);
  const shot = s.shot;
  if (!shot || s.over) return events;
  // Small sub-steps so fast shots can't pass through bubbles.
  const steps = Math.ceil((SPEED * dt) / 6);
  for (let k = 0; k < steps; k++) {
    shot.x += (shot.vx * dt) / steps;
    shot.y += (shot.vy * dt) / steps;
    if (shot.x < R || shot.x > W - R) {
      shot.x = shot.x < R ? 2 * R - shot.x : 2 * (W - R) - shot.x;
      shot.vx = -shot.vx;
      events.push('bounce');
    }
    if (touching(s, shot.x, shot.y)) {
      s.shot = null;
      stick(s, shot, events);
      break;
    }
  }
  return events;
}
