import { TUNES } from './tunes';

/**
 * Chimewright: marbles fall one row per beat through a board whose columns
 * are notes. A chime rings its column's note when a marble passes; a ramp
 * moves the marble one column over; a splitter makes two marbles; a flipper
 * sends marbles left and right in turn. Build the board that plays the tune.
 */
export const COLS = 8;
export const ROWS = 12;
export const NONE = 0;
export const CHIME = 1;
export const LEFT = 2;
export const RIGHT = 3;
export const SPLIT = 4;
export const FLIP = 5;
export const PIECES = 5;
/** Marbles in the studio may be dropped on any of this many beats. */
export const DROPS = 16;

export interface Drop {
  col: number;
  at: number;
}
export interface Note {
  at: number;
  col: number;
}
export interface Marble {
  col: number;
  row: number;
}
export interface Frame {
  marbles: Marble[];
  /** Columns that ring on this beat, in order. */
  rings: number[];
  /** Cells whose flipper now points right. */
  flipped: number[];
}
export const cell = (col: number, row: number) => row * COLS + col;
export const emptyBoard = () => new Array<number>(COLS * ROWS).fill(NONE);
export const pieces = (board: number[]) => board.filter((p) => p !== NONE).length;

/** Everything that happens, beat by beat, until the last marble is gone. */
export function play(board: number[], drops: Drop[]): Frame[] {
  const frames: Frame[] = [];
  const right = new Set<number>();
  const last = drops.reduce((a, d) => Math.max(a, d.at), -1);
  let next = new Set<number>();
  for (let t = 0; t <= last || next.size; t++) {
    const here = next;
    for (const d of drops) if (d.at === t) here.add(cell(d.col, 0));
    next = new Set();
    const go = (c: number, row: number) => {
      if (c >= 0 && c < COLS && row < ROWS) next.add(cell(c, row));
    };
    const rings = new Set<number>();
    const marbles: Marble[] = [];
    for (const i of [...here].sort((a, b) => a - b)) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      marbles.push({ col, row });
      const p = board[i];
      if (p === CHIME) rings.add(col);
      if (p === LEFT || p === SPLIT || (p === FLIP && !right.has(i))) go(col - 1, row + 1);
      if (p === RIGHT || p === SPLIT || (p === FLIP && right.has(i))) go(col + 1, row + 1);
      if (p === NONE || p === CHIME) go(col, row + 1);
      if (p === FLIP && !right.delete(i)) right.add(i);
    }
    frames.push({ marbles, rings: [...rings].sort((a, b) => a - b), flipped: [...right] });
  }
  return frames;
}
export const notesOf = (frames: Frame[]): Note[] => frames.flatMap((f, at) => f.rings.map((col) => ({ at, col })));
export const tuneOf = (board: number[], drops: Drop[]) => notesOf(play(board, drops));
const key = (n: Note) => n.at * COLS + n.col;
export interface Verdict {
  right: number;
  missed: number;
  extra: number;
}
export function judge(target: Note[], got: Note[]): Verdict {
  const want = new Set(target.map(key));
  const right = got.filter((n) => want.has(key(n))).length;
  return { right, missed: target.length - right, extra: got.length - right };
}
export const solved = (v: Verdict) => v.missed === 0 && v.extra === 0;

// ---- scales: eight notes each, as semitones above the root ------------------
export const SCALES: number[][] = [
  [0, 2, 4, 7, 9, 12, 14, 16], // bright (major pentatonic)
  [0, 3, 5, 7, 10, 12, 15, 17], // moonlit (minor pentatonic)
  [0, 2, 4, 5, 7, 9, 11, 12], // plain (major)
  [0, 2, 3, 7, 8, 12, 14, 15], // misty (hirajoshi)
];
const ROOTS = [60, 57, 60, 57];
export const freq = (scale: number, col: number) => 440 * 2 ** ((ROOTS[scale]! + SCALES[scale]![col]! - 69) / 12);

// ---- levels ---------------------------------------------------------------
export const WORLDS = 5;
export const PER_WORLD = 6;
export const LEVELS = TUNES.length;
/** Which pieces each world offers. */
export const toolsFor = (lv: number): number[] => [CHIME, ...(lv >= 6 ? [LEFT, RIGHT] : []), ...(lv >= 18 ? [SPLIT] : []), ...(lv >= 24 ? [FLIP] : [])];

export interface Level {
  scale: number;
  drops: Drop[];
  solution: number[];
  tune: Note[];
  par: number;
}
/** "0|a0 c4|a3 1b5": the scale, the drops (column letter and beat), then the pieces (kind, column, row). */
export function parse(spec: string): Level {
  const [scale = '0', d = '', b = ''] = spec.split('|');
  const col = (s: string) => s.charCodeAt(0) - 97;
  const drops = d.split(' ').map((s) => ({ col: col(s), at: Number(s.slice(1)) }));
  const solution = emptyBoard();
  for (const s of b.split(' ')) solution[cell(col(s[1]!), Number(s.slice(2)))] = Number(s[0]);
  return { scale: Number(scale), drops, solution, tune: tuneOf(solution, drops), par: pieces(solution) };
}
export const level = (lv: number) => parse(TUNES[lv]!);
export const starsFor = (used: number, par: number) => (used <= par ? 3 : used <= par + 3 ? 2 : 1);

export interface Progress {
  stars: number[];
  current: number;
}
export const newProgress = (): Progress => ({ stars: Array.from({ length: LEVELS }, () => 0), current: 0 });
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const unlocked = (p: Progress, lv: number) => lv % PER_WORLD === 0 || p.stars[lv]! > 0 || p.stars[lv - 1]! > 0;

// ---- the studio: your own tunes, kept and shared as short codes -------------
export interface Song {
  scale: number;
  drops: Drop[];
  board: number[];
}
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
/** Version, scale, two cells per character, then a pair of characters per marble. */
export function encode(s: Song): string {
  let out = `1${s.scale}`;
  for (let i = 0; i < s.board.length; i += 2) out += DIGITS[s.board[i]! * 6 + s.board[i + 1]!];
  for (const d of s.drops) out += DIGITS[d.col]! + DIGITS[d.at]!;
  return out;
}
export function decode(code: string | undefined): Song | null {
  const n = (COLS * ROWS) / 2;
  if (!code || code[0] !== '1' || code.length < n + 2 || code.length % 2) return null;
  const v = [...code].map((c) => DIGITS.indexOf(c));
  const scale = v[1]!;
  if (scale < 0 || scale >= SCALES.length) return null;
  const board: number[] = [];
  for (const x of v.slice(2, n + 2)) {
    if (x < 0 || x >= 36) return null;
    board.push(Math.floor(x / 6), x % 6);
  }
  const drops: Drop[] = [];
  for (let i = n + 2; i < v.length; i += 2) {
    const d = { col: v[i]!, at: v[i + 1]! };
    if (d.col < 0 || d.col >= COLS || d.at < 0 || d.at >= DROPS) return null;
    if (drops.some((e) => e.col === d.col && e.at === d.at)) return null;
    drops.push(d);
  }
  return { scale, drops, board };
}
/** What the studio opens with: a small tune to take apart. */
export const starterSong = (): Song => {
  const l = level(6);
  return { scale: l.scale, drops: l.drops, board: [...l.solution] };
};
