/**
 * Anagram Rush rules: make words from six letters before the clock runs out.
 *
 * - Each round deals the letters of a six-letter word, shuffled. Words of 3
 *   to 6 letters count, each letter tile used at most once per word.
 * - Points: 60 / 120 / 200 / 400 for 3 / 4 / 5 / 6 letters.
 * - Find any six-letter word to unlock the next round (which adds the time
 *   left over as a bonus, 5 points a second). When the clock runs out
 *   without one, the run is over.
 * - Words: the three-, four- and five-letter lists, the hand-picked six-letter
 *   seeds, and plurals (a word plus S) of any word one letter shorter.
 */
import type { Difficulty } from '../shared/difficulty';

export const SIZE = 6;
export const MIN = 3;
export const POINTS: Record<number, number> = { 3: 60, 4: 120, 5: 200, 6: 400 };
export const TIME: Record<Difficulty, number> = { easy: 150, normal: 120, hard: 90 };
export const TIME_BONUS = 5;

export interface Dictionary {
  /** Words by length (3–6). */
  byLen: Map<number, Set<string>>;
  seeds: string[];
}

export function makeDictionary(three: string[], four: string[], five: string[], seeds: string[]): Dictionary {
  return {
    byLen: new Map([
      [3, new Set(three)],
      [4, new Set(four)],
      [5, new Set(five)],
      [6, new Set(seeds)],
    ]),
    seeds,
  };
}

export function isWord(d: Dictionary, w: string): boolean {
  if (d.byLen.get(w.length)?.has(w)) return true;
  // A plural of a word one letter shorter.
  return w.length > MIN && w.endsWith('S') && !w.endsWith('SS') && !!d.byLen.get(w.length - 1)?.has(w.slice(0, -1));
}

const counts = (w: string) => {
  const c = new Map<string, number>();
  for (const ch of w) c.set(ch, (c.get(ch) ?? 0) + 1);
  return c;
};

/** True if `w` can be spelled with `letters` (each used once at most). */
export function canSpell(w: string, letters: string): boolean {
  const c = counts(letters);
  for (const ch of w) {
    const n = c.get(ch) ?? 0;
    if (!n) return false;
    c.set(ch, n - 1);
  }
  return true;
}

/** Every word these letters make, longest first then A–Z. */
export function allWords(d: Dictionary, letters: string): string[] {
  const out = new Set<string>();
  for (const [len, set] of d.byLen) {
    for (const w of set) if (canSpell(w, letters)) out.add(w);
    // Plurals of shorter words.
    if (len < SIZE && letters.includes('S'))
      for (const w of set) {
        const p = `${w}S`;
        if (!w.endsWith('S') && canSpell(p, letters)) out.add(p);
      }
  }
  return [...out].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
}

export interface RushState {
  seed: string;
  /** The six tiles in their current order. */
  tiles: string[];
  /** Indexes of tiles picked for the word being built. */
  picked: number[];
  found: string[];
  /** All the words this round's letters make. */
  possible: string[];
  round: number;
  time: number;
  limit: number;
  /** A six-letter word was found this round. */
  unlocked: boolean;
  score: number;
  over: boolean;
}

export function shuffleTiles(tiles: string[], rng: () => number): string[] {
  const t = [...tiles];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [t[i], t[j]] = [t[j]!, t[i]!];
  }
  return t;
}

export function startRound(d: Dictionary, seed: string, rng: () => number, prev: RushState | null, difficulty: Difficulty): RushState {
  let tiles = shuffleTiles([...seed], rng);
  // Don't deal the answer in order.
  for (let k = 0; k < 5 && isWord(d, tiles.join('')); k++) tiles = shuffleTiles(tiles, rng);
  return {
    seed,
    tiles,
    picked: [],
    found: [],
    possible: allWords(d, seed),
    round: prev ? prev.round + 1 : 1,
    time: TIME[difficulty],
    limit: TIME[difficulty],
    unlocked: false,
    score: prev?.score ?? 0,
    over: false,
  };
}

export const word = (s: RushState) => s.picked.map((i) => s.tiles[i]).join('');

export function pick(s: RushState, i: number): boolean {
  if (s.over || i < 0 || i >= s.tiles.length || s.picked.includes(i)) return false;
  s.picked.push(i);
  return true;
}

/** Pick the first free tile showing `letter` (for typing). */
export function pickLetter(s: RushState, letter: string): boolean {
  const i = s.tiles.findIndex((t, k) => t === letter && !s.picked.includes(k));
  return pick(s, i);
}

export function unpick(s: RushState): boolean {
  if (s.over || !s.picked.length) return false;
  s.picked.pop();
  return true;
}

export type SubmitResult = { ok: true; word: string; points: number; unlocked: boolean } | { ok: false; reason: 'short' | 'unknown' | 'again' | 'over' };

export function submit(s: RushState, d: Dictionary): SubmitResult {
  if (s.over) return { ok: false, reason: 'over' };
  const w = word(s);
  if (w.length < MIN) return { ok: false, reason: 'short' };
  s.picked = [];
  if (s.found.includes(w)) return { ok: false, reason: 'again' };
  if (!isWord(d, w)) return { ok: false, reason: 'unknown' };
  s.found.push(w);
  const points = POINTS[w.length]!;
  s.score += points;
  const unlocked = w.length === SIZE && !s.unlocked;
  if (w.length === SIZE) s.unlocked = true;
  return { ok: true, word: w, points, unlocked };
}

/** Run the clock. Returns 'next' or 'over' when the round ends, else null. */
export function tick(s: RushState, dt: number): 'next' | 'over' | null {
  if (s.over) return null;
  s.time = Math.max(0, s.time - dt);
  if (s.time > 0) return null;
  if (s.unlocked) return 'next';
  s.over = true;
  return 'over';
}

/** End the round early once it's unlocked; banks the time left. */
export function finishRound(s: RushState): number {
  const bonus = s.unlocked ? Math.ceil(s.time) * TIME_BONUS : 0;
  s.score += bonus;
  s.time = 0;
  return bonus;
}

/** Seeds in a fixed order for a daily run (or any seeded order). */
export function seedOrder(seeds: string[], rng: () => number): string[] {
  return shuffleTiles(seeds, rng);
}
