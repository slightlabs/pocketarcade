/**
 * Letter Ladder rules: turn one four-letter word into another by changing one
 * letter at a time; every step must be a real word.
 *
 * - A run is five ladders. Each has a par: the fewest steps it takes using
 *   everyday words (puzzles are built so that path exists).
 * - Points per ladder: 100 × par, minus 25 for each step over par and 50 for
 *   each hint, never below 20. Matching or beating par is the goal.
 * - Back takes the last rung off; tapping an earlier rung climbs back down to
 *   it. A hint adds the next word of a shortest path.
 */
import type { Difficulty } from '../shared/difficulty';

export const LEN = 4;
export const ROUNDS = 5;
export const PARS: Record<Difficulty, number[]> = {
  easy: [2, 3, 3, 3, 4],
  normal: [3, 3, 4, 4, 5],
  hard: [4, 5, 5, 6, 6],
};
export const HINT_COST = 50;
export const OVER_COST = 25;

export interface Ladder {
  start: string;
  target: string;
  par: number;
}

export interface LadderState {
  ladders: Ladder[];
  round: number;
  chain: string[];
  current: string;
  hints: number;
  /** Points per finished ladder. */
  points: number[];
  score: number;
  over: boolean;
}

/** Words one letter away from `w` that are in `words`. */
export function neighbours(w: string, words: Set<string>): string[] {
  const out: string[] = [];
  for (let i = 0; i < w.length; i++)
    for (let c = 65; c <= 90; c++) {
      const ch = String.fromCharCode(c);
      if (ch === w[i]) continue;
      const x = w.slice(0, i) + ch + w.slice(i + 1);
      if (words.has(x)) out.push(x);
    }
  return out;
}

/** Steps from `from` to every reachable word. */
export function distances(from: string, words: Set<string>): Map<string, number> {
  const d = new Map<string, number>([[from, 0]]);
  const q = [from];
  for (let k = 0; k < q.length; k++) {
    const u = q[k]!;
    for (const v of neighbours(u, words))
      if (!d.has(v)) {
        d.set(v, d.get(u)! + 1);
        q.push(v);
      }
  }
  return d;
}

export const oneApart = (a: string, b: string) => a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1;

/** Build a ladder with this par from everyday words. */
export function makeLadder(common: string[], rng: () => number, par: number, avoid = new Set<string>()): Ladder {
  const set = new Set(common);
  for (let tries = 0; tries < 400; tries++) {
    const start = common[Math.floor(rng() * common.length)]!;
    if (avoid.has(start)) continue;
    const d = distances(start, set);
    const far = [...d].filter(([w, n]) => n === par && !avoid.has(w)).map(([w]) => w);
    if (far.length) return { start, target: far[Math.floor(rng() * far.length)]!, par };
  }
  throw new Error(`No ladder of length ${par}`);
}

export function createLadderState(common: string[], rng: () => number, difficulty: Difficulty = 'normal'): LadderState {
  const used = new Set<string>();
  const ladders = PARS[difficulty].map((par) => {
    const l = makeLadder(common, rng, par, used);
    used.add(l.start).add(l.target);
    return l;
  });
  return { ladders, round: 0, chain: [ladders[0]!.start], current: '', hints: 0, points: [], score: 0, over: false };
}

export const ladder = (s: LadderState) => s.ladders[s.round]!;
export const steps = (s: LadderState) => s.chain.length - 1;

export function ladderPoints(par: number, taken: number, hints: number): number {
  return Math.max(20, 100 * par - OVER_COST * Math.max(0, taken - par) - HINT_COST * hints);
}

export function typeLetter(s: LadderState, letter: string): boolean {
  if (s.over || s.current.length >= LEN || !/^[A-Z]$/.test(letter)) return false;
  s.current += letter;
  return true;
}

export function eraseLetter(s: LadderState): boolean {
  if (s.over || !s.current) return false;
  s.current = s.current.slice(0, -1);
  return true;
}

export type StepResult =
  | { ok: true; solved: boolean; points: number }
  | { ok: false; reason: 'short' | 'unknown' | 'notOne' | 'used' | 'over' };

function climb(s: LadderState, word: string): StepResult {
  s.chain.push(word);
  s.current = '';
  if (word !== ladder(s).target) return { ok: true, solved: false, points: 0 };
  const pts = ladderPoints(ladder(s).par, steps(s), s.hints);
  s.points.push(pts);
  s.score += pts;
  return { ok: true, solved: true, points: pts };
}

/** Add the typed word as the next rung. */
export function submitWord(s: LadderState, isWord: (w: string) => boolean): StepResult {
  if (s.over) return { ok: false, reason: 'over' };
  const w = s.current;
  if (w.length < LEN) return { ok: false, reason: 'short' };
  if (!oneApart(w, s.chain[s.chain.length - 1]!)) return { ok: false, reason: 'notOne' };
  if (s.chain.includes(w)) return { ok: false, reason: 'used' };
  if (!isWord(w) && w !== ladder(s).target) return { ok: false, reason: 'unknown' };
  return climb(s, w);
}

/** Climb back down to rung `i` (0 is the start word). */
export function backTo(s: LadderState, i: number): boolean {
  if (s.over || i < 0 || i >= s.chain.length - 1) return false;
  s.chain.length = i + 1;
  s.current = '';
  return true;
}

/**
 * The next word on a shortest path to the target, preferring everyday words.
 * Returns null only if the target can't be reached from here.
 */
export function hintWord(s: LadderState, common: Set<string>, all: Set<string>): string | null {
  const last = s.chain[s.chain.length - 1]!;
  const target = ladder(s).target;
  for (const words of [common, all]) {
    if (!words.has(last) && words === common) continue;
    const pool = new Set(words).add(last).add(target);
    const d = distances(target, pool);
    const here = d.get(last);
    if (here === undefined) continue;
    const next = neighbours(last, pool).find((w) => d.get(w) === here - 1 && !s.chain.includes(w));
    if (next) return next;
  }
  return null;
}

export function takeHint(s: LadderState, common: Set<string>, all: Set<string>): StepResult | null {
  if (s.over) return null;
  const w = hintWord(s, common, all);
  if (!w) return null;
  s.hints++;
  return climb(s, w);
}

/** Move on after a solved ladder; returns true when the run is over. */
export function nextLadder(s: LadderState): boolean {
  if (s.round + 1 >= s.ladders.length) {
    s.over = true;
    return true;
  }
  s.round++;
  s.chain = [ladder(s).start];
  s.current = '';
  s.hints = 0;
  return false;
}

/** Index of the letter that changed between two rungs (or -1). */
export const changedAt = (a: string, b: string) => [...b].findIndex((c, i) => c !== a[i]);
