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

export type Kind = 'count' | 'flash' | 'add' | 'more' | 'ten';
export interface Round {
  kind: Kind;
  /** The number to tap: the count, a sum, a difference or what's left to make ten. */
  answer: number;
  /** Second group for add and more (left group is `shape`, right group this). */
  shape2?: Shape;
  colour2?: string;
  count2?: number;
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
  return { kind: 'count', answer: count, shape, colour, count, things, choices: choicesFor(count, rng), grid };
}

/** Three choices: the answer and two near misses (never below one, so every choice can be typed). */
function choicesFor(answer: number, rng: () => number): number[] {
  const wrong = new Set<number>();
  while (wrong.size < 2) {
    const d = between(1, 3, rng) * (rng() < 0.5 ? -1 : 1);
    const v = answer + d;
    if (v >= 1 && v !== answer) wrong.add(v);
  }
  return [answer, ...wrong].sort((a, b) => a - b);
}

// ---------------------------------------------------------------- Counting Trail

export const TRAIL_ROUNDS = 6;
export interface Stage {
  kinds: Kind[];
  max: number;
  /** Other shapes mixed in, for count and flash. */
  noise: number;
}
export const STAGES: Stage[] = [
  { kinds: ['count'], max: 5, noise: 0 },
  { kinds: ['count'], max: 8, noise: 3 },
  { kinds: ['flash'], max: 5, noise: 0 },
  { kinds: ['add'], max: 6, noise: 0 },
  { kinds: ['count'], max: 10, noise: 5 },
  { kinds: ['more'], max: 6, noise: 0 },
  { kinds: ['flash'], max: 8, noise: 2 },
  { kinds: ['add'], max: 10, noise: 0 },
  { kinds: ['ten'], max: 9, noise: 0 },
  { kinds: ['count', 'add'], max: 12, noise: 5 },
  { kinds: ['more', 'ten'], max: 9, noise: 0 },
  { kinds: ['count', 'flash', 'add', 'more', 'ten'], max: 15, noise: 6 },
];

/** Side-by-side spots: the left group in the left half, the right group in the right. */
/** Reading order (top to bottom, then left to right), so the reveal counts along naturally. */
const band = (p: { y: number }) => Math.round(p.y * 5);
const reading = (a: { x: number; y: number }, b: { x: number; y: number }) => band(a) - band(b) || a.x - b.x;
function halves(a: number, b: number, rng: () => number) {
  const left = spots(a, rng).at.map((p) => ({ x: 0.04 + p.x * 0.42, y: p.y })).sort(reading);
  const right = spots(b, rng).at.map((p) => ({ x: 0.54 + p.x * 0.42, y: p.y })).sort(reading);
  return { left, right };
}

export function makeTrailRound(stage: number, rng: () => number, k: number): Round {
  const st = STAGES[stage]!;
  const kind = st.kinds[k % st.kinds.length]!;
  const shape = pick(SHAPES, rng);
  const colour = pick(COLOURS, rng);
  if (kind === 'count' || kind === 'flash') {
    const count = between(Math.max(1, Math.floor(st.max / 3)), st.max, rng);
    const { at, grid } = spots(count + st.noise, rng);
    const things: Thing[] = at.slice(0, count).sort(reading).map((p) => ({ shape, colour, ...p }));
    for (let n = 0; n < st.noise; n++) things.push({ shape: pick(SHAPES.filter((x) => x !== shape), rng), colour: pick(COLOURS, rng), ...at[count + n]! });
    return { kind, answer: count, shape, colour, count, things, choices: choicesFor(count, rng), grid };
  }
  if (kind === 'ten') {
    // A ten-frame with some cells filled: how many more make ten?
    const count = between(1, Math.min(9, st.max), rng);
    const things: Thing[] = Array.from({ length: count }, (_, n) => ({ shape, colour, x: 0.14 + (n % 5) * 0.18, y: n < 5 ? 0.33 : 0.67 }));
    return { kind, answer: 10 - count, shape, colour, count, things, choices: choicesFor(10 - count, rng), grid: [5, 2] };
  }
  const shape2 = pick(SHAPES.filter((x) => x !== shape), rng);
  const colour2 = pick(COLOURS.filter((c) => c !== colour), rng);
  let a = between(1, Math.max(1, st.max - 1), rng);
  let b = between(1, Math.max(1, st.max - a), rng);
  if (kind === 'more') {
    // Left always has more, so the question reads naturally.
    b = between(1, Math.max(1, Math.min(st.max - 1, 6)), rng);
    a = b + between(1, Math.max(1, st.max - b), rng);
  }
  const { left, right } = halves(a, b, rng);
  const things: Thing[] = [...left.map((p) => ({ shape, colour, ...p })), ...right.map((p) => ({ shape: shape2, colour: colour2, ...p }))];
  const answer = kind === 'add' ? a + b : a - b;
  return { kind, answer, shape, colour, count: a, shape2, colour2, count2: b, things, choices: choicesFor(answer, rng), grid: [Math.ceil(Math.sqrt(Math.max(a, b) * 1.4)) * 2, Math.ceil(Math.sqrt(Math.max(a, b) * 1.4)) + 1] };
}

/** Stars for first-try answers out of six. */
export const stageStars = (firstTry: number) => (firstTry >= 6 ? 3 : firstTry >= 4 ? 2 : 1);

/** Points for a round answered right on try 1 or 2 (0 after that). */
export const roundPoints = (level: Difficulty, tries: number) => (tries === 1 ? ROUND_POINTS[level] : tries === 2 ? Math.round(ROUND_POINTS[level] / 2) : 0);
