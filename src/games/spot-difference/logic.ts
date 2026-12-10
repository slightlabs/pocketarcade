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
  /** Rotation in radians (a 'turn' change flips it upside down). */
  turn?: number;
}

/** Shapes that look different upside down. */
export const TURNABLE: readonly Shape[] = ['triangle', 'heart', 'moon', 'drop', 'star'];

export type Change = 'gone' | 'colour' | 'shape' | 'size' | 'move' | 'turn';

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

/** Options for a walk scene; a quick game uses the level's defaults. */
export interface GenOpts {
  items: number;
  diffs: number;
  changes: readonly Change[];
  /** Leave out colours that vanish on a dark sky. */
  dark?: boolean;
}
const DARK = ['#1e293b', '#92400e', '#8b5cf6', '#3b82f6'];
const QUICK_CHANGES = ['gone', 'colour', 'shape', 'size'] as const;

const ALL_COLOURS = COLOURS;

export function generate(level: Difficulty, rng: () => number): Puzzle {
  return generateWith({ items: ITEMS[level], diffs: DIFFS[level], changes: QUICK_CHANGES }, rng);
}

export function generateWith(o: GenOpts, rng: () => number): Puzzle {
  const COLOURS = o.dark ? ALL_COLOURS.filter((c) => !DARK.includes(c)) : ALL_COLOURS;
  for (;;) {
    const items: Item[] = [];
    for (let tries = 0; tries < 600 && items.length < o.items; tries++) {
      const size = 0.09 + rng() * 0.06;
      const x = 0.08 + rng() * 0.84;
      const y = 0.12 + rng() * 0.78;
      // Keep apart: centres at least the bigger size plus a margin apart (y scaled to width units).
      const ok = items.every((it) => Math.hypot(it.x - x, (it.y - y) * ASPECT) > Math.max(it.size, size) + 0.04);
      if (!ok) continue;
      items.push({ shape: pickFrom(SHAPES, rng), x, y, size, colour: pickFrom(COLOURS, rng) });
    }
    if (items.length < o.items) continue;
    const order = items.map((_, i) => i);
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [order[k], order[j]] = [order[j]!, order[k]!];
    }
    const b: (Item | null)[] = items.map((it) => ({ ...it }));
    const diffs: Puzzle['diffs'] = [];
    for (const index of order.slice(0, o.diffs)) {
      const it = items[index]!;
      // Turning a round, symmetric shape would show nothing.
      const allowed = o.changes.filter((c) => c !== 'turn' || TURNABLE.includes(it.shape));
      const change = pickFrom(allowed, rng);
      if (change === 'gone') b[index] = null;
      else if (change === 'colour') b[index] = { ...it, colour: pickFrom(COLOURS.filter((c) => c !== it.colour), rng) };
      else if (change === 'shape') b[index] = { ...it, shape: pickFrom(SHAPES.filter((s) => s !== it.shape), rng) };
      else if (change === 'move') {
        // A small hop sideways or up, staying in the picture.
        const dx = (rng() < 0.5 ? -1 : 1) * 0.05;
        b[index] = { ...it, x: it.x + dx > 0.06 && it.x + dx < 0.94 ? it.x + dx : it.x - dx };
      } else if (change === 'turn') b[index] = { ...it, turn: Math.PI };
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
    const moved = p.b[d.index];
    // A moved object counts at either spot.
    const dist = Math.min(Math.hypot(it.x - x, (it.y - y) * ASPECT), moved ? Math.hypot(moved.x - x, (moved.y - y) * ASPECT) : Infinity);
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

// ---------------------------------------------------------------- Picture Walk

export type Place = 'meadow' | 'beach' | 'night' | 'snow';
export const PLACES: Place[] = ['meadow', 'beach', 'night', 'snow'];
export interface Scene {
  place: Place;
  items: number;
  diffs: number;
  changes: readonly Change[];
  dark?: boolean;
}
const ALL: readonly Change[] = ['gone', 'colour', 'shape', 'size', 'move', 'turn'];
export const SCENES: Scene[] = [
  { place: 'meadow', items: 8, diffs: 3, changes: ['gone', 'colour'] },
  { place: 'meadow', items: 10, diffs: 4, changes: ['gone', 'colour', 'shape'] },
  { place: 'meadow', items: 11, diffs: 5, changes: QUICK_CHANGES },
  { place: 'beach', items: 10, diffs: 4, changes: ['colour', 'size', 'move'] },
  { place: 'beach', items: 12, diffs: 5, changes: ['gone', 'shape', 'move'] },
  { place: 'beach', items: 13, diffs: 6, changes: ['gone', 'colour', 'size', 'move'] },
  { place: 'night', items: 11, diffs: 5, changes: ['colour', 'shape', 'turn'], dark: true },
  { place: 'night', items: 13, diffs: 6, changes: ['gone', 'move', 'turn'], dark: true },
  { place: 'night', items: 14, diffs: 6, changes: ALL, dark: true },
  { place: 'snow', items: 13, diffs: 6, changes: ['size', 'move', 'turn'] },
  { place: 'snow', items: 15, diffs: 7, changes: ALL },
  { place: 'snow', items: 16, diffs: 8, changes: ALL },
];
export const sceneOf = (i: number): GenOpts => SCENES[i]!;
/** Par in seconds: about nine seconds a difference. */
export const scenePar = (i: number) => SCENES[i]!.diffs * 9;
/** Three stars under par with at most one slip; two within double par; one for finishing. Hints cost a star each. */
export function sceneStars(i: number, secs: number, wrong: number, hints: number): number {
  const base = secs <= scenePar(i) && wrong <= 1 ? 3 : secs <= scenePar(i) * 2 && wrong <= 4 ? 2 : 1;
  return Math.max(1, base - hints);
}
