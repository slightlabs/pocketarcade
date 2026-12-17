import { dailyRng } from '../shared/daily';
import { createRng } from '../shared/math';
import { THEMES } from './words';

/**
 * Unravel: every letter in the grid belongs to a hidden word on one theme.
 * Trace a word through touching letters and it comes undone; the letters above
 * drop. Use them all. Puzzles are knitted backwards, last word first, so there
 * is always at least one order that works.
 */
export type Lang = 'en' | 'es';
export interface Puzzle {
  clue: string;
  cols: number;
  rows: number;
  /** Columns of letters, bottom first. */
  grid: string[][];
  /** One winning order, with each word's cells at the time it is traced. */
  solution: { word: string; path: Cell[] }[];
}
export interface Cell {
  c: number;
  /** Height above the bottom row. */
  r: number;
}
export interface State {
  grid: string[][];
  left: string[];
  found: string[];
}

const touching = (a: Cell, b: Cell) => Math.abs(a.c - b.c) <= 1 && Math.abs(a.r - b.r) <= 1 && (a.c !== b.c || a.r !== b.r);
export const isPath = (p: Cell[]) => p.every((a, i) => (i === 0 || touching(a, p[i - 1]!)) && p.every((b, j) => j === i || a.c !== b.c || a.r !== b.r));
export const spell = (grid: string[][], p: Cell[]) => p.map((a) => grid[a.c]?.[a.r] ?? '').join('');
export const remove = (grid: string[][], p: Cell[]): string[][] => grid.map((col, c) => col.filter((_, r) => !p.some((a) => a.c === c && a.r === r)));

function shuffle<T>(a: T[], rng: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
/** Words from the theme whose letters fill the grid exactly, none inside another. */
function choose(words: string[], total: number, rng: () => number): string[] | null {
  const out: string[] = [];
  let left = total;
  for (const w of shuffle([...words], rng)) {
    const rest = left - w.length;
    if (rest < 0 || rest === 1 || rest === 2 || out.some((o) => o.includes(w) || w.includes(o))) continue;
    out.push(w);
    left = rest;
    if (!left) return out;
  }
  return null;
}
/** Knit a word in: a random path through the taller grid, with the old letters lifted around it. */
function knit(grid: string[][], word: string, rows: number, rng: () => number): { grid: string[][]; path: Cell[] } | null {
  const cols = grid.length;
  for (let tries = 0; tries < 60; tries++) {
    const path: Cell[] = [{ c: Math.floor(rng() * cols), r: Math.floor(rng() * rows) }];
    while (path.length < word.length) {
      const a = path.at(-1)!;
      const next: Cell[] = [];
      for (let dc = -1; dc <= 1; dc++)
        for (let dr = -1; dr <= 1; dr++) {
          const n = { c: a.c + dc, r: a.r + dr };
          if (n.c >= 0 && n.c < cols && n.r >= 0 && n.r < rows && !path.some((p) => p.c === n.c && p.r === n.r)) next.push(n);
        }
      if (!next.length) break;
      path.push(next[Math.floor(rng() * next.length)]!);
    }
    if (path.length < word.length) continue;
    const out = grid.map((col, c) => {
      const mine = path.map((p, i) => ({ r: p.r, ch: word[i]! })).filter((_, i) => path[i]!.c === c);
      const h = col.length + mine.length;
      if (h > rows || mine.some((m) => m.r >= h)) return null;
      const old = [...col];
      return Array.from({ length: h }, (_, r) => mine.find((m) => m.r === r)?.ch ?? old.shift()!);
    });
    if (out.every((c) => c !== null)) return { grid: out as string[][], path };
  }
  return null;
}
export function makePuzzle(lang: Lang, theme: number, cols: number, rows: number, rng: () => number): Puzzle {
  const t = THEMES[lang][theme]!;
  for (;;) {
    const words = choose(t.words, cols * rows, rng);
    if (!words) continue;
    let grid: string[][] = Array.from({ length: cols }, () => []);
    const solution: Puzzle['solution'] = [];
    for (const word of words) {
      const k = knit(grid, word, rows, rng);
      if (!k) break;
      grid = k.grid;
      solution.unshift({ word, path: k.path });
    }
    if (solution.length === words.length) return { clue: t.clue, cols, rows, grid, solution };
  }
}

export const PACKS = 5;
export const PER_PACK = 12;
export const LEVELS = PACKS * PER_PACK;
const SIZES: [number, number][] = [[4, 4], [5, 4], [5, 5], [5, 6], [6, 6], [6, 7]];
export function levelPuzzle(lang: Lang, lv: number): Puzzle {
  const pack = Math.floor(lv / PER_PACK);
  const [c, r] = SIZES[Math.min(5, pack + (lv % PER_PACK >= 6 ? 1 : 0))]!;
  // Stepping by seven visits every theme before any comes back.
  return makePuzzle(lang, (lv * 7 + pack) % THEMES[lang].length, c, r, createRng((lv + 1) * 7919 + (lang === 'es' ? 5 : 0)));
}
export function dailyPuzzle(lang: Lang, day: string): Puzzle {
  const rng = dailyRng(day, `unravel-${lang}`);
  return makePuzzle(lang, Math.floor(rng() * THEMES[lang].length), 5, 6, rng);
}

export const begin = (p: Puzzle): State => ({ grid: p.grid.map((c) => [...c]), left: p.solution.map((s) => s.word), found: [] });
/** Undo a word if the path spells one that is still hidden. */
export function trace(s: State, path: Cell[]): State | null {
  if (!isPath(path)) return null;
  const word = spell(s.grid, path);
  if (!s.left.includes(word)) return null;
  return { grid: remove(s.grid, path), left: s.left.filter((w) => w !== word), found: [...s.found, word] };
}
/** Every way to trace a word; N also finds Ñ, for keyboards without one. */
export function paths(grid: string[][], word: string): Cell[][] {
  const out: Cell[][] = [];
  const same = (a: string | undefined, b: string | undefined) => a === b || (a === 'Ñ' && b === 'N');
  const go = (p: Cell[]) => {
    if (p.length === word.length) return void out.push([...p]);
    const a = p.at(-1)!;
    for (let c = a.c - 1; c <= a.c + 1; c++)
      for (let r = a.r - 1; r <= a.r + 1; r++)
        if (same(grid[c]?.[r], word[p.length]) && !p.some((q) => q.c === c && q.r === r)) {
          p.push({ c, r });
          go(p);
          p.pop();
        }
  };
  grid.forEach((col, c) => col.forEach((ch, r) => same(ch, word[0]) && go([{ c, r }])));
  return out;
}
/**
 * A path to trace next that still leads to the end, 'stuck' if there is none,
 * or null if the search gave up (rare; treat it as "keep going").
 */
export function nextMove(s: State, budget = 4000): Cell[] | 'stuck' | null {
  const dead = new Set<string>();
  let left = budget;
  const go = (t: State): Cell[] | boolean | null => {
    if (!t.left.length) return true;
    const key = t.grid.map((c) => c.join('')).join('|');
    if (dead.has(key)) return false;
    if (--left < 0) return null;
    // Rarest word first: if one has no path at all it might appear later, so it only goes to the back.
    const all = t.left.map((w) => paths(t.grid, w)).sort((a, b) => a.length - b.length);
    let unsure = false;
    for (const ps of all) for (const p of ps) {
      const n = trace(t, p);
      const r = n && go(n);
      if (r === null) unsure = true;
      else if (r) return p;
    }
    if (unsure) return null;
    dead.add(key);
    return false;
  };
  const r = go(s);
  return r === false ? 'stuck' : r === true ? null : r;
}
/** For typed words: the path to take, preferring one that doesn't tangle the rest. */
export function findTyped(s: State, word: string): Cell[] | null {
  const all = paths(s.grid, word).filter((p) => s.left.includes(spell(s.grid, p)));
  return all.find((p) => nextMove(trace(s, p)!) !== 'stuck') ?? all[0] ?? null;
}

export const starsFor = (helps: number) => (helps === 0 ? 3 : helps <= 3 ? 2 : 1);
export const dailyScore = (helps: number, secs: number) => Math.max(50, 300 - helps * 20) + Math.max(0, 200 - Math.floor(secs));
export interface Progress {
  stars: number[];
  current: number;
}
export const newProgress = (): Progress => ({ stars: Array.from({ length: LEVELS }, () => 0), current: 0 });
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const unlocked = (p: Progress, lv: number) => lv % PER_PACK === 0 || p.stars[lv]! > 0 || p.stars[lv - 1]! > 0;
