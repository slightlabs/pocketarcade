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

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'moon', 'flower', 'drop', 'plus'] as const;
export type Shape = (typeof SHAPES)[number];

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
