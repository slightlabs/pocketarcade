/**
 * Word Fit rules: a fill-in crossword. The grid's words are listed (no clues);
 * fit every word into its place.
 *
 * - One word starts filled in. Pick a slot and a word of the same length; it
 *   goes in only if it agrees with every crossing word already placed.
 * - Any arrangement where every slot is filled and all crossings agree wins
 *   (if two words could swap, either way counts).
 * - Points: a base per difficulty, plus up to 2 a second for speed (under
 *   five minutes), minus 25 for each word that didn't fit. At least 100.
 */
import type { Difficulty } from '../shared/difficulty';

export type Dir = 'across' | 'down';

export interface Slot {
  word: string;
  r: number;
  c: number;
  dir: Dir;
}

export interface Layout {
  rows: number;
  cols: number;
  slots: Slot[];
}

export const LEVELS: Record<Difficulty, { words: number; size: number; base: number }> = {
  easy: { words: 6, size: 9, base: 600 },
  normal: { words: 9, size: 10, base: 1000 },
  hard: { words: 12, size: 11, base: 1500 },
};
export const MISS_COST = 25;
export const SPEED_SECONDS = 300;

const step = (d: Dir): [number, number] => (d === 'across' ? [0, 1] : [1, 0]);
export const cellsOf = (s: Pick<Slot, 'r' | 'c' | 'dir'>, len: number): [number, number][] => {
  const [dr, dc] = step(s.dir);
  return Array.from({ length: len }, (_, i) => [s.r + dr * i, s.c + dc * i] as [number, number]);
};

/** Try to lay out `count` words crossing each other in a size×size box. */
export function buildLayout(pool: string[], rng: () => number, count: number, size: number): Layout | null {
  const grid = new Map<string, string>();
  const key = (r: number, c: number) => `${r},${c}`;
  const at = (r: number, c: number) => grid.get(key(r, c));
  const slots: Slot[] = [];
  const words = [...pool];
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [words[i], words[j]] = [words[j]!, words[i]!];
  }

  const fits = (w: string, r: number, c: number, dir: Dir): number => {
    const [dr, dc] = step(dir);
    const er = r + dr * (w.length - 1);
    const ec = c + dc * (w.length - 1);
    if (r < 0 || c < 0 || er >= size || ec >= size) return -1;
    if (at(r - dr, c - dc) || at(er + dr, ec + dc)) return -1;
    let crossings = 0;
    for (let i = 0; i < w.length; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const there = at(rr, cc);
      if (there) {
        if (there !== w[i]) return -1;
        // Can't run along another word in the same direction.
        if (slots.some((s) => s.dir === dir && cellsOf(s, s.word.length).some(([a, b]) => a === rr && b === cc))) return -1;
        crossings++;
      } else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return -1; // touching side by side
    }
    return crossings;
  };
  const place = (w: string, r: number, c: number, dir: Dir) => {
    cellsOf({ r, c, dir }, w.length).forEach(([rr, cc], i) => grid.set(key(rr, cc), w[i]!));
    slots.push({ word: w, r, c, dir });
  };

  const first = words.find((w) => w.length >= 5) ?? words[0]!;
  place(first, Math.floor(size / 2), Math.floor((size - first.length) / 2), 'across');
  for (const w of words) {
    if (slots.length >= count) break;
    if (slots.some((s) => s.word === w)) continue;
    const options: { r: number; c: number; dir: Dir; score: number }[] = [];
    for (const [k, letter] of grid) {
      const [gr, gc] = k.split(',').map(Number) as [number, number];
      for (let i = 0; i < w.length; i++) {
        if (w[i] !== letter) continue;
        for (const dir of ['across', 'down'] as Dir[]) {
          const [dr, dc] = step(dir);
          const n = fits(w, gr - dr * i, gc - dc * i, dir);
          if (n > 0) options.push({ r: gr - dr * i, c: gc - dc * i, dir, score: n + rng() });
        }
      }
    }
    if (!options.length) continue;
    options.sort((a, b) => b.score - a.score);
    const o = options[0]!;
    place(w, o.r, o.c, o.dir);
  }
  if (slots.length < count) return null;

  // Crop to the words.
  const cells = slots.flatMap((s) => cellsOf(s, s.word.length));
  const r0 = Math.min(...cells.map(([r]) => r));
  const c0 = Math.min(...cells.map(([, c]) => c));
  const rows = Math.max(...cells.map(([r]) => r)) - r0 + 1;
  const cols = Math.max(...cells.map(([, c]) => c)) - c0 + 1;
  return { rows, cols, slots: slots.map((s) => ({ ...s, r: s.r - r0, c: s.c - c0 })) };
}

export function makeLayout(pool: string[], rng: () => number, difficulty: Difficulty): Layout {
  const { words, size } = LEVELS[difficulty];
  for (let k = 0; k < 200; k++) {
    const l = buildLayout(pool, rng, words, size);
    if (l) return l;
  }
  throw new Error('No layout');
}

export interface FitState {
  layout: Layout;
  /** The word list shown to the player (every word but the starter), shortest first. */
  words: string[];
  /** Word index (into `words`) in each slot; -1 empty, -2 the starter. */
  placed: number[];
  misses: number;
  time: number;
  won: boolean;
  score: number;
  difficulty: Difficulty;
}

export function createFitState(layout: Layout, difficulty: Difficulty = 'normal'): FitState {
  // The longest word starts filled in.
  let starter = 0;
  layout.slots.forEach((s, i) => {
    if (s.word.length > layout.slots[starter]!.word.length) starter = i;
  });
  const words = layout.slots
    .filter((_, i) => i !== starter)
    .map((s) => s.word)
    .sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  const placed = layout.slots.map((_, i) => (i === starter ? -2 : -1));
  return { layout, words, placed, misses: 0, time: 0, won: false, score: 0, difficulty };
}

export const slotWord = (s: FitState, i: number): string | null => {
  const p = s.placed[i]!;
  return p === -2 ? s.layout.slots[i]!.word : p >= 0 ? s.words[p]! : null;
};

/** Letters showing in the grid, keyed "r,c". */
export function letters(s: FitState, skip = -1): Map<string, string> {
  const out = new Map<string, string>();
  s.layout.slots.forEach((slot, i) => {
    const w = i === skip ? null : slotWord(s, i);
    if (w) cellsOf(slot, w.length).forEach(([r, c], k) => out.set(`${r},${c}`, w[k]!));
  });
  return out;
}

export const usedWords = (s: FitState) => new Set(s.placed.filter((p) => p >= 0));

export type PlaceResult = { ok: true; won: boolean } | { ok: false; reason: 'length' | 'clash' | 'locked' | 'over' };

/** Put word `w` (index into `words`) in slot `i`, moving it from elsewhere if needed. */
export function placeWord(s: FitState, i: number, w: number): PlaceResult {
  if (s.won) return { ok: false, reason: 'over' };
  const slot = s.layout.slots[i]!;
  if (s.placed[i] === -2) return { ok: false, reason: 'locked' };
  const word = s.words[w]!;
  if (word.length !== slot.word.length) return { ok: false, reason: 'length' };
  const from = s.placed.indexOf(w);
  const shown = letters(s, i);
  // Ignore the word's own letters where it's moving from.
  if (from >= 0 && from !== i) {
    const fromSlot = s.layout.slots[from]!;
    const others = letters({ ...s, placed: s.placed.map((p, k) => (k === from ? -1 : p)) }, i);
    cellsOf(fromSlot, word.length).forEach(([r, c]) => {
      const k = `${r},${c}`;
      if (others.has(k)) shown.set(k, others.get(k)!);
      else shown.delete(k);
    });
  }
  const clash = cellsOf(slot, word.length).some(([r, c], k) => {
    const there = shown.get(`${r},${c}`);
    return there !== undefined && there !== word[k];
  });
  if (clash) {
    s.misses++;
    return { ok: false, reason: 'clash' };
  }
  if (from >= 0) s.placed[from] = -1;
  s.placed[i] = w;
  if (s.placed.every((p) => p !== -1)) {
    s.won = true;
    s.score = finalScore(s);
  }
  return { ok: true, won: s.won };
}

export function removeWord(s: FitState, i: number): boolean {
  if (s.won || s.placed[i]! < 0) return false;
  s.placed[i] = -1;
  return true;
}

export function finalScore(s: FitState): number {
  const speed = Math.max(0, SPEED_SECONDS - Math.floor(s.time)) * 2;
  return Math.max(100, LEVELS[s.difficulty].base + speed - MISS_COST * s.misses);
}

/** Slots covering a cell (one or two). */
export function slotsAt(s: FitState, r: number, c: number): number[] {
  return s.layout.slots.flatMap((slot, i) => (cellsOf(slot, slot.word.length).some(([a, b]) => a === r && b === c) ? [i] : []));
}
