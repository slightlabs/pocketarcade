/**
 * Count Up: a counting quiz for young players. Each round shows a scene of
 * shapes and asks how many of one shape there are; tap the right number.
 *
 * - Easy: 1–5 of one shape, nothing else. Normal: 2–10 with other shapes
 *   mixed in. Hard: 4–15 with more distractors, including the same shape
 *   in other colours (count the shape, any colour).
 * - Ten rounds. A right first answer earns the full round points, a right
 *   second answer half; after two misses the answer is shown.
 */
import type { Difficulty } from '../shared/difficulty';
import { SHAPES, type Shape } from '../shared/shapes';

export const ROUNDS = 10;
export const ROUND_POINTS: Record<Difficulty, number> = { easy: 10, normal: 15, hard: 20 };
const RANGE: Record<Difficulty, [number, number]> = { easy: [1, 5], normal: [2, 10], hard: [4, 15] };
const DISTRACTORS: Record<Difficulty, [number, number]> = { easy: [0, 0], normal: [2, 5], hard: [5, 9] };
export const COLOURS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#ec4899', '#8b5cf6', '#f97316'];

export interface Thing {
  shape: Shape;
  colour: string;
  /** Centre, as fractions of the scene. */
  x: number;
  y: number;
}

export interface Round {
  shape: Shape;
  colour: string;
  count: number;
  things: Thing[];
  /** Three different numbers, one of them the answer, in ascending order. */
  choices: number[];
  /** Columns and rows of the spot grid (things fit inside one cell). */
  grid: [number, number];
}

const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)]!;
const between = (lo: number, hi: number, rng: () => number) => lo + Math.floor(rng() * (hi - lo + 1));

/** Spots spread over a jittered grid so things never overlap. */
function spots(total: number, rng: () => number): { at: { x: number; y: number }[]; grid: [number, number] } {
  const cols = Math.ceil(Math.sqrt(total * 1.4));
  const rows = Math.ceil((total * 1.25) / cols) + 1;
  const cells: { x: number; y: number }[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      cells.push({ x: (c + 0.5 + (rng() - 0.5) * 0.4) / cols, y: (r + 0.5 + (rng() - 0.5) * 0.4) / rows });
  for (let k = cells.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [cells[k], cells[j]] = [cells[j]!, cells[k]!];
  }
  return { at: cells.slice(0, total), grid: [cols, rows] };
}

export function makeRound(level: Difficulty, rng: () => number, avoid?: number): Round {
  const [lo, hi] = RANGE[level];
  let count = between(lo, hi, rng);
  if (count === avoid) count = count === hi ? lo : count + 1;
  const shape = pick(SHAPES, rng);
  const colour = pick(COLOURS, rng);
  const [dlo, dhi] = DISTRACTORS[level];
  const others = between(dlo, dhi, rng);
  const { at, grid } = spots(count + others, rng);
  const things: Thing[] = [];
  for (let k = 0; k < count; k++) {
    // Hard: the counted shape comes in any colour.
    things.push({ shape, colour: level === 'hard' ? pick(COLOURS, rng) : colour, ...at[k]! });
  }
  for (let k = 0; k < others; k++) {
    const s = pick(
      SHAPES.filter((x) => x !== shape),
      rng,
    );
    things.push({ shape: s, colour: pick(COLOURS, rng), ...at[count + k]! });
  }
  // Two wrong answers close to the right one.
  const wrong = new Set<number>();
  while (wrong.size < 2) {
    const d = between(1, 3, rng) * (rng() < 0.5 ? -1 : 1);
    const v = count + d;
    if (v >= 1 && v !== count) wrong.add(v);
  }
  return { shape, colour, count, things, choices: [count, ...wrong].sort((a, b) => a - b), grid };
}

/** Points for a round answered right on try 1 or 2 (0 after that). */
export const roundPoints = (level: Difficulty, tries: number) => (tries === 1 ? ROUND_POINTS[level] : tries === 2 ? Math.round(ROUND_POINTS[level] / 2) : 0);
