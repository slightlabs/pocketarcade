/**
 * Spot the Difference: two generated pictures, the second with a few changes.
 *
 * - A scene is a list of objects (the shared bold shapes) placed apart from
 *   each other on a simple landscape, in coordinates 0–1.
 * - Each difference changes one object: removed, recoloured, swapped for
 *   another shape, or resized. Changed objects are far enough apart that a
 *   tap can only mean one of them.
 * - Points: the level's base, plus up to the same again for speed, minus 5%
 *   of the base per wrong tap and 10% per hint.
 */
import type { Difficulty } from '../shared/difficulty';
import { SHAPES, type Shape } from '../shared/shapes';

export const DIFFS: Record<Difficulty, number> = { easy: 3, normal: 5, hard: 7 };
const ITEMS: Record<Difficulty, number> = { easy: 9, normal: 12, hard: 15 };
export const BASE: Record<Difficulty, number> = { easy: 60, normal: 100, hard: 150 };
export const PAR: Record<Difficulty, number> = { easy: 45, normal: 75, hard: 110 };

/** Bright colours that read well on the landscape. */
export const COLOURS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#ec4899', '#8b5cf6', '#f97316', '#06b6d4', '#92400e', '#1e293b'];

export interface Item {
  shape: Shape;
  x: number;
  y: number;
  /** Size as a fraction of the picture width. */
  size: number;
  colour: string;
}

export type Change = 'gone' | 'colour' | 'shape' | 'size';

export interface Puzzle {
  a: Item[];
  /** The second picture; a removed object is null. */
  b: (Item | null)[];
  /** Indices of changed objects, and how each changed. */
  diffs: { index: number; change: Change }[];
}

/** The picture's height as a fraction of its width. */
export const ASPECT = 0.68;

const pickFrom = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)]!;

export function generate(level: Difficulty, rng: () => number): Puzzle {
  for (;;) {
    const items: Item[] = [];
    for (let tries = 0; tries < 400 && items.length < ITEMS[level]; tries++) {
      const size = 0.09 + rng() * 0.06;
      const x = 0.08 + rng() * 0.84;
      const y = 0.12 + rng() * 0.78;
      // Keep apart: centres at least the bigger size plus a margin apart (y scaled to width units).
      const ok = items.every((it) => Math.hypot(it.x - x, (it.y - y) * ASPECT) > Math.max(it.size, size) + 0.04);
      if (!ok) continue;
      items.push({ shape: pickFrom(SHAPES, rng), x, y, size, colour: pickFrom(COLOURS, rng) });
    }
    if (items.length < ITEMS[level]) continue;
    const order = items.map((_, i) => i);
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [order[k], order[j]] = [order[j]!, order[k]!];
    }
    const b: (Item | null)[] = items.map((it) => ({ ...it }));
    const diffs: Puzzle['diffs'] = [];
    for (const index of order.slice(0, DIFFS[level])) {
      const it = items[index]!;
      const change = pickFrom(['gone', 'colour', 'shape', 'size'] as const, rng);
      if (change === 'gone') b[index] = null;
      else if (change === 'colour') b[index] = { ...it, colour: pickFrom(COLOURS.filter((c) => c !== it.colour), rng) };
      else if (change === 'shape') b[index] = { ...it, shape: pickFrom(SHAPES.filter((s) => s !== it.shape), rng) };
      else b[index] = { ...it, size: it.size > 0.12 ? it.size * 0.55 : it.size * 1.6 };
      diffs.push({ index, change });
    }
    return { a: items, b, diffs };
  }
}

/**
 * The difference at a point in picture coordinates (fractions of the width
 * and height), or -1. `slack` widens the target for small fingers.
 */
export function diffAt(p: Puzzle, x: number, y: number, found: Set<number>, slack = 0.05): number {
  let best = -1;
  let bestD = Infinity;
  p.diffs.forEach((d, k) => {
    if (found.has(k)) return;
    const it = p.a[d.index]!;
    const big = Math.max(it.size, p.b[d.index]?.size ?? 0);
    const dist = Math.hypot(it.x - x, (it.y - y) * ASPECT);
    if (dist <= big / 2 + slack && dist < bestD) {
      bestD = dist;
      best = k;
    }
  });
  return best;
}

export function points(level: Difficulty, seconds: number, wrong: number, hints: number): number {
  const base = BASE[level];
  const speed = Math.round(base * Math.max(0, 1 - seconds / (PAR[level] * 2)));
  return Math.max(0, base + speed - Math.round(base * (0.05 * wrong + 0.1 * hints)));
}
