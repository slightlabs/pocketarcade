/**
 * Memory Match: turn over two cards at a time to find matching pairs.
 *
 * - Cards show simple coloured shapes (drawn, not emoji, so they look the
 *   same on every device). Each shape appears exactly twice.
 * - A turn is two cards. Points: the level's base plus up to the same again
 *   for finishing in few turns (par is 1.5 turns per pair), so careful play
 *   is rewarded but there's no clock.
 */
import type { Difficulty } from '../shared/difficulty';
import { SHAPES } from '../shared/shapes';

export { SHAPES };

export const LAYOUT: Record<Difficulty, { cols: number; rows: number }> = {
  easy: { cols: 3, rows: 4 },
  normal: { cols: 4, rows: 4 },
  hard: { cols: 4, rows: 5 },
};
export const BASE: Record<Difficulty, number> = { easy: 60, normal: 100, hard: 150 };

/** A shuffled deck of shape indices, each appearing twice. */
export function deal(pairs: number, rng: () => number): number[] {
  const picks = SHAPES.map((_, i) => i);
  for (let k = picks.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [picks[k], picks[j]] = [picks[j]!, picks[k]!];
  }
  const deck = [...picks.slice(0, pairs), ...picks.slice(0, pairs)];
  for (let k = deck.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [deck[k], deck[j]] = [deck[j]!, deck[k]!];
  }
  return deck;
}

export type Phase = 'pick1' | 'pick2' | 'show';

export interface State {
  deck: number[];
  matched: boolean[];
  /** Cards face up this turn. */
  open: number[];
  turns: number;
  phase: Phase;
}

export const newState = (deck: number[]): State => ({ deck, matched: deck.map(() => false), open: [], turns: 0, phase: 'pick1' });

/**
 * Turn over card `i`. Returns 'match', 'miss', 'flip' (first card of a turn)
 * or null if the tap does nothing.
 */
export function pick(s: State, i: number): 'match' | 'miss' | 'flip' | null {
  if (s.phase === 'show' || s.matched[i] || s.open.includes(i) || i < 0 || i >= s.deck.length) return null;
  s.open.push(i);
  if (s.phase === 'pick1') {
    s.phase = 'pick2';
    return 'flip';
  }
  s.turns++;
  const [a, b] = s.open as [number, number];
  if (s.deck[a] === s.deck[b]) {
    s.matched[a] = s.matched[b] = true;
    s.open = [];
    s.phase = 'pick1';
    return 'match';
  }
  s.phase = 'show';
  return 'miss';
}

/** Turn the two mismatched cards back down. */
export function hide(s: State): void {
  if (s.phase !== 'show') return;
  s.open = [];
  s.phase = 'pick1';
}

export const finished = (s: State) => s.matched.every(Boolean);

export function points(level: Difficulty, pairs: number, turns: number): number {
  const base = BASE[level];
  const par = Math.ceil(pairs * 1.5);
  return base + Math.round(base * Math.min(1, par / Math.max(1, turns)));
}

// ---------------------------------------------------------------- Sticker Trail

/** A card's value: shape index plus 10 for its "twin" colour (the same shape in a second colour). */
export const shapeOf = (v: number) => v % 10;
export const isTwin = (v: number) => v >= 10;
/** Second colours for twin cards: the same shape, clearly a different card. */
export const TWIN_COLOURS = ['#7f1d1d', '#1e3a8a', '#065f46', '#a16207', '#9d174d', '#4c1d95', '#0f172a', '#9a3412', '#075985', '#166534'];

export interface TrailLevel {
  pairs: number;
  cols: number;
  rows: number;
  /** Some pairs come in two colours of the same shape. */
  twins: boolean;
  /** After a miss, two face-down cards swap places. */
  swap: boolean;
}
export const TRAIL: TrailLevel[] = [
  { pairs: 3, cols: 3, rows: 2, twins: false, swap: false },
  { pairs: 4, cols: 4, rows: 2, twins: false, swap: false },
  { pairs: 5, cols: 4, rows: 3, twins: false, swap: false },
  { pairs: 6, cols: 4, rows: 3, twins: false, swap: false },
  { pairs: 8, cols: 4, rows: 4, twins: false, swap: false },
  { pairs: 6, cols: 4, rows: 3, twins: true, swap: false },
  { pairs: 8, cols: 4, rows: 4, twins: true, swap: false },
  { pairs: 9, cols: 3, rows: 6, twins: true, swap: false },
  { pairs: 10, cols: 4, rows: 5, twins: true, swap: false },
  { pairs: 12, cols: 4, rows: 6, twins: true, swap: false },
  { pairs: 6, cols: 4, rows: 3, twins: false, swap: true },
  { pairs: 8, cols: 4, rows: 4, twins: false, swap: true },
  { pairs: 8, cols: 4, rows: 4, twins: true, swap: true },
  { pairs: 10, cols: 4, rows: 5, twins: true, swap: true },
  { pairs: 12, cols: 4, rows: 6, twins: true, swap: true },
];

/** Deal a trail level: with twins, half the shapes appear in both colours, so look closely. */
export function dealTrail(t: TrailLevel, rng: () => number): number[] {
  const shapes = SHAPES.map((_, i) => i);
  for (let k = shapes.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [shapes[k], shapes[j]] = [shapes[j]!, shapes[k]!];
  }
  const values: number[] = [];
  if (t.twins) {
    const twinned = Math.floor(t.pairs / 2);
    for (let k = 0; k < twinned; k++) values.push(shapes[k]!, shapes[k]! + 10);
    for (let k = twinned; values.length < t.pairs; k++) values.push(shapes[k]!);
  } else values.push(...shapes.slice(0, t.pairs));
  const deck = [...values, ...values];
  for (let k = deck.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [deck[k], deck[j]] = [deck[j]!, deck[k]!];
  }
  return deck;
}

/** After a miss on a swap level: two face-down cards trade places. Returns them, or null if fewer than two remain. */
export function swapTwo(s: State, rng: () => number): [number, number] | null {
  const down = s.deck.map((_, i) => i).filter((i) => !s.matched[i] && !s.open.includes(i));
  if (down.length < 2) return null;
  const a = down.splice(Math.floor(rng() * down.length), 1)[0]!;
  const b = down[Math.floor(rng() * down.length)]!;
  [s.deck[a], s.deck[b]] = [s.deck[b]!, s.deck[a]!];
  return [a, b];
}

export const trailPar = (pairs: number) => Math.ceil(pairs * 1.6);
export const trailStars = (pairs: number, turns: number) => (turns <= trailPar(pairs) ? 3 : turns <= trailPar(pairs) * 1.4 ? 2 : 1);
