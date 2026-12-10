/**
 * Loomwork: weaving drafts as a puzzle.
 *
 * - Each warp thread (a column) is threaded through one shaft.
 * - Each pick (a row of weft) lifts a set of shafts.
 * - Where a lifted warp crosses a pick, the warp's colour shows; elsewhere the weft's does.
 * - Set the threading, the lifts or both so the cloth matches the pattern. Any draft whose
 *   cloth looks the same counts, so the colours, not the marks, are what has to match.
 */

export type Given = 'threading' | 'lifts' | 'none';
export interface Draft {
  /** Shaft per column. */
  threading: number[];
  /** Lifted shafts per row. */
  lifts: boolean[][];
}
export interface Level {
  cols: number;
  rows: number;
  shafts: number;
  warp: string[];
  weft: string[];
  /** Which half of the draft the player is given. */
  given: Given;
  answer: Draft;
}

export const PALETTE = ['#f8fafc', '#1e293b', '#b91c1c', '#1d4ed8', '#ca8a04', '#15803d', '#7c3aed', '#ea580c'];

/** The colour showing at a crossing. */
export const shows = (lv: Pick<Level, 'warp' | 'weft'>, d: Draft, r: number, c: number) => (d.lifts[r]![d.threading[c]!] ? lv.warp[c]! : lv.weft[r]!);
export const cloth = (lv: Level, d: Draft) => Array.from({ length: lv.rows }, (_, r) => Array.from({ length: lv.cols }, (_, c) => shows(lv, d, r, c)));
export const matches = (lv: Level, d: Draft) => {
  const want = cloth(lv, lv.answer);
  return want.every((row, r) => row.every((col, c) => shows(lv, d, r, c) === col));
};
/** How many crossings already look right. */
export const progress = (lv: Level, d: Draft) => {
  const want = cloth(lv, lv.answer);
  let n = 0;
  want.forEach((row, r) => row.forEach((col, c) => (n += shows(lv, d, r, c) === col ? 1 : 0)));
  return n / (lv.rows * lv.cols);
};

/** The player's starting draft: the given half filled in, the rest blank. */
export const startDraft = (lv: Level): Draft => ({
  threading: lv.given === 'threading' ? [...lv.answer.threading] : new Array(lv.cols).fill(0),
  lifts: lv.given === 'lifts' ? lv.answer.lifts.map((r) => [...r]) : Array.from({ length: lv.rows }, () => new Array(lv.shafts).fill(false)),
});

type Rng = () => number;
const pick = <T>(rng: Rng, xs: readonly T[]) => xs[Math.floor(rng() * xs.length)]!;

/** Classic threadings: straight, point (there and back), and blocks. */
function threadingFor(kind: 'straight' | 'point' | 'block' | 'broken', cols: number, k: number): number[] {
  if (kind === 'straight') return Array.from({ length: cols }, (_, c) => c % k);
  if (kind === 'point') {
    const cycle = [...Array.from({ length: k }, (_, i) => i), ...Array.from({ length: k - 2 }, (_, i) => k - 2 - i)];
    return Array.from({ length: cols }, (_, c) => cycle[c % cycle.length]!);
  }
  if (kind === 'block') return Array.from({ length: cols }, (_, c) => (Math.floor(c / 2) % 2) * 2 + (c % 2) % Math.max(1, k - 2));
  return Array.from({ length: cols }, (_, c) => [0, 1, 3, 2][c % 4]! % k);
}
/** Classic lift sequences: plain, twill steps, and twill there and back. */
function liftsFor(kind: 'plain' | 'twill' | 'wave' | 'basket', rows: number, k: number, span: number): boolean[][] {
  return Array.from({ length: rows }, (_, r) => {
    const out = new Array(k).fill(false);
    if (kind === 'plain') for (let s = 0; s < k; s++) out[s] = s % 2 === r % 2;
    else if (kind === 'basket') for (let s = 0; s < k; s++) out[s] = Math.floor(s / 2) % 2 === Math.floor(r / 2) % 2;
    else {
      const period = 2 * k - 2;
      const step = kind === 'twill' ? r % k : (r % period < k ? r % period : period - (r % period));
      for (let j = 0; j < span; j++) out[(step + j) % k] = true;
    }
    return out;
  });
}

export interface Chapter {
  name: 'plain' | 'twill' | 'colour' | 'thread' | 'both';
  given: Given;
  shafts: number;
  size: [number, number];
}
export const CHAPTERS: Chapter[] = [
  { name: 'plain', given: 'threading', shafts: 2, size: [6, 6] },
  { name: 'twill', given: 'threading', shafts: 4, size: [8, 8] },
  { name: 'colour', given: 'threading', shafts: 4, size: [10, 10] },
  { name: 'thread', given: 'lifts', shafts: 4, size: [10, 10] },
  { name: 'both', given: 'none', shafts: 4, size: [10, 10] },
];
export const PER_CHAPTER = 5;
export const LEVEL_COUNT = CHAPTERS.length * PER_CHAPTER;

/** A level from its number; the same every time. */
export function levelAt(n: number, rng: Rng): Level {
  const ch = CHAPTERS[Math.floor(n / PER_CHAPTER)]!;
  const [cols, rows] = ch.size;
  const k = ch.shafts;
  for (;;) {
    const threading = threadingFor(k === 2 ? 'straight' : pick(rng, ['straight', 'point', 'block', 'broken'] as const), cols, k);
    const lifts = liftsFor(k === 2 ? 'plain' : pick(rng, ch.name === 'twill' ? (['twill', 'wave'] as const) : (['twill', 'wave', 'basket', 'plain'] as const)), rows, k, k === 2 ? 1 : 1 + Math.floor(rng() * 2));
    // Colours: one each way early on; stripes and checks later, which make colour-and-weave patterns.
    const a = pick(rng, PALETTE.slice(2));
    const b = pick(rng, PALETTE.slice(0, 2));
    const striped = ch.name !== 'plain' && ch.name !== 'twill';
    const band = 1 + Math.floor(rng() * 2);
    const warp = Array.from({ length: cols }, (_, c) => (striped && Math.floor(c / band) % 2 ? b : a));
    const weft = Array.from({ length: rows }, (_, r) => (striped && Math.floor(r / band) % 2 ? a : b));
    const lv: Level = { cols, rows, shafts: k, warp, weft, given: ch.given, answer: { threading, lifts } };
    // Every shaft is used, and the pattern isn't one flat colour.
    if (new Set(threading).size < k) continue;
    const flat = new Set(cloth(lv, lv.answer).flat()).size < 2;
    if (flat) continue;
    // The start can't already match.
    if (matches(lv, startDraft(lv))) continue;
    return lv;
  }
}
export const levelSeed = (n: number) => 9100 + n * 53;
export const starsFor = (tips: number) => Math.max(1, 3 - tips);
