import type { Difficulty } from '../shared/difficulty';
import { STRINGS, type StepWords } from './strings';

const EN = STRINGS.en.steps;

/**
 * Balance Bench rules (algebra with pictures):
 * - Each mystery shape has a whole-number weight from 1 to 9.
 * - Several balanced scales show shapes and numbered weights; work out what
 *   every shape weighs. Each puzzle has exactly one answer, and can be worked
 *   out step by step without guessing.
 * - Fill in every weight and press Check: right first time scores 100, each
 *   wrong check costs 25 (never below 25). A run is six puzzles.
 */

export const PUZZLES = 6;
export const MAX_WEIGHT = 9;
export const SHAPE_NAMES = ['triangle', 'circle', 'square', 'star'] as const;

export interface Side {
  /** How many of each shape (indexed like SHAPE_NAMES). */
  shapes: number[];
  /** A plain numbered weight on this side, or 0 for none. */
  weight: number;
}

export interface Scale {
  left: Side;
  right: Side;
}

export interface Puzzle {
  weights: number[];
  scales: Scale[];
}

const int = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

export const sideTotal = (s: Side, w: number[]) => s.shapes.reduce((sum, n, i) => sum + n * w[i]!, s.weight);
export const balanced = (sc: Scale, w: number[]) => sideTotal(sc.left, w) === sideTotal(sc.right, w);
export const itemCount = (s: Side) => s.shapes.reduce((a, b) => a + b, 0) + (s.weight ? 1 : 0);

/** Number of weight assignments (each 1–9) that balance every scale, stopping at `limit`. */
export function countSolutions(scales: Scale[], k: number, limit = 2): number {
  let found = 0;
  const w = new Array<number>(k).fill(1);
  const total = MAX_WEIGHT ** k;
  for (let n = 0; n < total; n++) {
    let m = n;
    for (let i = 0; i < k; i++) {
      w[i] = (m % MAX_WEIGHT) + 1;
      m = Math.floor(m / MAX_WEIGHT);
    }
    if (scales.every((sc) => balanced(sc, w)) && ++found >= limit) return found;
  }
  return found;
}

export function shapesFor(diff: Difficulty, index: number): number {
  if (diff === 'easy') return index < 3 ? 2 : 3;
  if (diff === 'normal') return 3;
  return index < 2 ? 3 : 4;
}

function randomScale(rng: () => number, k: number, w: number[], twoSided: boolean): Scale | null {
  const left = new Array<number>(k).fill(0);
  const right = new Array<number>(k).fill(0);
  const items = int(rng, 1, 4);
  for (let i = 0; i < items; i++) left[int(rng, 0, k - 1)]!++;
  if (twoSided && rng() < 0.6) {
    const r = int(rng, 1, 2);
    for (let i = 0; i < r; i++) right[int(rng, 0, k - 1)]!++;
  }
  // Cancel shapes that appear on both sides.
  for (let i = 0; i < k; i++) {
    const c = Math.min(left[i]!, right[i]!);
    left[i]! -= c;
    right[i]! -= c;
  }
  const l = { shapes: left, weight: 0 };
  const r = { shapes: right, weight: 0 };
  const diff = sideTotal(l, w) - sideTotal(r, w);
  if (diff > 0) r.weight = diff;
  else if (diff < 0) l.weight = -diff;
  if (sideTotal(l, w) === 0 || itemCount(l) === 0 || itemCount(r) === 0) return null;
  if (itemCount(l) > 5 || itemCount(r) > 5) return null;
  // The bigger pile goes on the left so scales read like "shapes = number".
  return itemCount(r) > itemCount(l) ? { left: r, right: l } : { left: l, right: r };
}

/** A scale holding only one kind of shape against a number: a place to start. */
const isFoothold = (sc: Scale) =>
  sc.left.shapes.filter(Boolean).length === 1 && sc.right.shapes.every((n) => n === 0) && sc.left.weight === 0;

export function generatePuzzle(rng: () => number, diff: Difficulty, index: number): Puzzle {
  const k = shapesFor(diff, index);
  const twoSided = diff === 'hard' || (diff === 'normal' && index >= 3);
  for (let attempt = 0; ; attempt++) {
    const weights = Array.from({ length: k }, () => int(rng, 1, MAX_WEIGHT));
    if (new Set(weights).size < k && rng() < 0.7) continue; // mostly different weights
    const count = attempt > 400 ? k + 1 : k;
    const scales: Scale[] = [];
    for (let guard = 0; scales.length < count && guard < 50; guard++) {
      const sc = randomScale(rng, k, weights, twoSided);
      if (sc && !scales.some((s) => JSON.stringify(s) === JSON.stringify(sc))) scales.push(sc);
    }
    if (scales.length < count) continue;
    if (diff !== 'hard' && !scales.some(isFoothold)) continue;
    // Easy and Normal go one shape at a time; Hard may need scales compared. Never guesswork.
    const steps = solveSteps({ weights, scales }, diff === 'hard');
    // At most one comparison more than there are shapes: longer chains are a slog (and overflow the panel).
    if (!steps || steps.length > k + 1) continue;
    if (countSolutions(scales, k) !== 1) continue;
    return { weights, scales };
  }
}

function sideText(s: Side, known: Set<number>, w: number[], words: StepWords): string {
  const parts: string[] = [];
  s.shapes.forEach((n, i) => n && parts.push(words.some(i, n) + (known.has(i) ? ` (${n * w[i]!})` : '')));
  if (s.weight) parts.push(String(s.weight));
  return parts.join(' + ');
}

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Unknown shapes on a scale as "how many more on the left", and the weight that difference balances. */
function difference(sc: Scale, known: Set<number>, w: number[], k: number) {
  const c = Array.from({ length: k }, (_, i) => (known.has(i) ? 0 : sc.left.shapes[i]! - sc.right.shapes[i]!));
  const knownSide = (s: Side) => s.weight + s.shapes.reduce((sum, n, i) => sum + (known.has(i) ? n * w[i]! : 0), 0);
  return { c, v: knownSide(sc.right) - knownSide(sc.left) };
}


/**
 * Explain the puzzle step by step. Mostly one shape at a time: find a scale
 * with just one unknown kind of shape and work it out. When none is left and
 * `compare` is on, take one scale's contents away from another's (like
 * subtracting equations) to get a simpler scale. Returns null if stuck.
 * Scales are numbered from 1, as drawn.
 */
export function solveSteps(p: Puzzle, compare = true, words: StepWords = EN): string[] | null {
  const k = p.weights.length;
  const known = new Set<number>();
  const steps: string[] = [];
  // Scales worked out by comparing, with the names used in the text.
  const extra: { sc: Scale; name: string }[] = [];
  const all = () => [...p.scales.map((sc, i) => ({ sc, name: words.scale(i + 1) })), ...extra];
  while (known.size < k) {
    let progressed = false;
    for (const { sc } of all()) {
      const unknown = [0, 1, 2, 3].slice(0, k).filter((i) => !known.has(i) && (sc.left.shapes[i] || sc.right.shapes[i]));
      if (unknown.length !== 1) continue;
      const u = unknown[0]!;
      const onLeft = sc.left.shapes[u]! > 0;
      const mine = onLeft ? sc.left : sc.right;
      const other = onLeft ? sc.right : sc.left;
      const n = mine.shapes[u]!;
      const w = p.weights[u]!;
      const rhs = sideText(other, known, p.weights, words);
      if (itemCount(mine) === 1 && n === 1) steps.push(words.alone(u, rhs, w));
      else steps.push(capital(words.equation(sideText(mine, known, p.weights, words), rhs, u, n, w)));
      known.add(u);
      progressed = true;
    }
    if (progressed) continue;
    if (!compare) return null;
    // Compare two scales: if one holds everything the other does and more, the extra balances the difference.
    // Prefer comparisons that leave a single kind of shape, since those finish a shape off at once.
    const list = all();
    const seen = new Set(list.map(({ sc }) => JSON.stringify(difference(sc, known, p.weights, k).c)));
    let best: { A: (typeof list)[number]; B: (typeof list)[number]; d: number[]; v: number } | null = null;
    const kinds = (d: number[]) => d.filter(Boolean).length * 100 + d.reduce((x, y) => x + y, 0);
    for (const A of list) {
      for (const B of list) {
        if (A === B) continue;
        const a = difference(A.sc, known, p.weights, k);
        const b = difference(B.sc, known, p.weights, k);
        const d = a.c.map((x, i) => x - b.c[i]!);
        if (d.some((x) => x < 0) || d.every((x) => x === 0) || seen.has(JSON.stringify(d))) continue;
        if (!best || kinds(d) < kinds(best.d)) best = { A, B, d, v: a.v - b.v };
      }
    }
    if (best) {
      const { A, B, d, v } = best;
      steps.push(capital(words.compare(A.name, B.name, d, v)));
      const only = d.findIndex((n) => n !== 0);
      // One shape exactly: the step already says what it weighs. Otherwise keep the result as a new scale.
      if (d.filter(Boolean).length === 1 && d[only] === 1) known.add(only);
      else extra.push({ sc: { left: { shapes: d, weight: 0 }, right: { shapes: new Array<number>(k).fill(0), weight: v } }, name: words.lastResult });
      progressed = true;
    }
    if (!progressed || steps.length > 12) return null;
  }
  return steps;
}

/** Score for a solved puzzle after `wrongChecks` failed checks. */
export const puzzlePoints = (wrongChecks: number) => Math.max(25, 100 - 25 * wrongChecks);

/** Which guesses are wrong (true = wrong). */
export const checkGuess = (p: Puzzle, guess: number[]) => p.weights.map((w, i) => guess[i] !== w);
