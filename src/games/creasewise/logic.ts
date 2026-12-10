/**
 * Creasewise: fold a printed sheet along its creases until the view from above matches the target. Each square has
 * a front and a back; a fold flips the moving part over the crease, reversing its layers and showing their backs.
 * Puzzles are made by folding a random sheet, so every one is solvable in its par.
 */
export type Sym = number; // 0 = blank paper, 1..6 = glyphs
export interface Layer {
  f: Sym;
  b: Sym;
  up: boolean; // front facing up
}
export type Stack = Layer[]; // bottom → top
export interface Sheet {
  w: number;
  h: number;
  cells: Stack[]; // row-major
}
/** A fold: crease line k (1..w-1 or 1..h-1); `dir` is where the moving part goes. */
export interface Fold {
  axis: 'v' | 'h';
  k: number;
  dir: 1 | -1; // v: 1 = left part over to the right, -1 = right part over to the left; h: 1 = top down, -1 = bottom up
}
export interface Puzzle {
  start: Sheet;
  target: (Sym | null)[]; // top view; null = no paper
  tw: number;
  th: number;
  par: number;
  solution: Fold[];
}
export const LEVELS = 30;

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const top = (st: Stack): Sym | null => {
  const l = st[st.length - 1];
  return l ? (l.up ? l.f : l.b) : null;
};
export const view = (sh: Sheet) => sh.cells.map(top);
export const clone = (sh: Sheet): Sheet => ({ w: sh.w, h: sh.h, cells: sh.cells.map((s) => s.map((l) => ({ ...l }))) });

/** Every fold that can be made on this sheet. */
export function folds(sh: Sheet): Fold[] {
  const out: Fold[] = [];
  for (let k = 1; k < sh.w; k++) out.push({ axis: 'v', k, dir: 1 }, { axis: 'v', k, dir: -1 });
  for (let k = 1; k < sh.h; k++) out.push({ axis: 'h', k, dir: 1 }, { axis: 'h', k, dir: -1 });
  return out;
}

export function fold(sh: Sheet, fd: Fold): Sheet {
  const { w, h } = sh;
  const n = fd.axis === 'v' ? w : h;
  const k = fd.k;
  // Positions along the folding axis after the fold, before shifting to start at 0.
  const map = (c: number) => {
    const moving = fd.dir === 1 ? c < k : c >= k;
    return { pos: moving ? 2 * k - 1 - c : c, moving };
  };
  let lo = Infinity;
  let hi = -Infinity;
  for (let c = 0; c < n; c++) {
    const p = map(c).pos;
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  const nn = hi - lo + 1;
  const nw = fd.axis === 'v' ? nn : w;
  const nh = fd.axis === 'v' ? h : nn;
  const cells: Stack[] = Array.from({ length: nw * nh }, () => []);
  // Stationary paper first, then the moving part flipped on top.
  for (const pass of [false, true])
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const along = fd.axis === 'v' ? x : y;
        const m = map(along);
        if (m.moving !== pass) continue;
        const p = m.pos - lo;
        const nx = fd.axis === 'v' ? p : x;
        const ny = fd.axis === 'v' ? y : p;
        const src = sh.cells[y * w + x]!;
        const dst = cells[ny * nw + nx]!;
        if (pass) for (let i = src.length - 1; i >= 0; i--) dst.push({ ...src[i]!, up: !src[i]!.up });
        else for (const l of src) dst.push({ ...l });
      }
  return { w: nw, h: nh, cells };
}

export const matches = (sh: Sheet, p: Puzzle) => sh.w === p.tw && sh.h === p.th && view(sh).every((v, i) => v === p.target[i]);

/** Sheet size, fold count and the smallest target picture (in squares) for level i. */
export function shapeOf(i: number): { w: number; h: number; n: number; minArea: number } {
  if (i < 3) return { w: 2 + i, h: 1, n: 1, minArea: 1 + Math.floor(i / 2) };
  if (i < 9) return { w: 3 + (i % 2), h: 2 + (i >= 6 ? 1 : 0), n: 2, minArea: 2 + (i >= 6 ? 1 : 0) };
  if (i < 17) return { w: 4, h: 3 + (i >= 13 ? 1 : 0), n: 3, minArea: 3 + (i >= 13 ? 1 : 0) };
  if (i < 24) return { w: 5, h: 4 + (i >= 21 ? 1 : 0), n: 4, minArea: 4 + (i >= 21 ? 1 : 0) };
  return { w: 6, h: 5 + (i >= 28 ? 1 : 0), n: 5, minArea: 5 + (i >= 27 ? 1 : 0) };
}

export function makePuzzle(i: number): Puzzle {
  const s = { seed: 7349 * (i + 1) + 17 };
  const { w, h, n, minArea } = shapeOf(i);
  for (let attempt = 0; ; attempt++) {
    const cells: Stack[] = [];
    const glyphs = Math.min(6, 3 + Math.floor(i / 6));
    for (let c = 0; c < w * h; c++) {
      const f = rand(s) < 0.62 ? 1 + Math.floor(rand(s) * glyphs) : 0;
      const b = rand(s) < 0.55 ? 1 + Math.floor(rand(s) * glyphs) : 0;
      cells.push([{ f, b, up: true }]);
    }
    const start: Sheet = { w, h, cells };
    let sh = start;
    const solution: Fold[] = [];
    for (let k = 0; k < n; k++) {
      // Keep enough paper for the folds still to come.
      const left = n - k - 1;
      const opts = folds(sh).filter((fd) => {
        const r = fold(sh, fd);
        return r.w * r.h >= minArea + left;
      });
      if (!opts.length) break;
      const fd = opts[Math.floor(rand(s) * opts.length)]!;
      solution.push(fd);
      sh = fold(sh, fd);
    }
    const target = view(sh);
    const glyphCount = target.filter((v) => v !== null && v > 0).length;
    const p: Puzzle = { start, target, tw: sh.w, th: sh.h, par: solution.length, solution };
    if (solution.length === n && sh.w * sh.h >= minArea && glyphCount >= Math.min(2, target.length) && (attempt > 30 || shortest(p, n - 1) === null)) return p;
  }
}

/** Breadth-first search for a solution of at most `max` folds. */
export function shortest(p: Puzzle, max: number): Fold[] | null {
  let layer: { sh: Sheet; path: Fold[] }[] = [{ sh: p.start, path: [] }];
  for (let d = 0; d <= max; d++) {
    for (const { sh, path } of layer) if (matches(sh, p)) return path;
    if (d === max) break;
    const next: typeof layer = [];
    for (const { sh, path } of layer) for (const fd of folds(sh)) next.push({ sh: fold(sh, fd), path: [...path, fd] });
    layer = next;
    if (layer.length > 15000) return null;
  }
  return null;
}

export interface Career {
  stars: number[];
}
export const newCareer = (): Career => ({ stars: Array(LEVELS).fill(0) });
export const starsFor = (p: Puzzle, used: number) => (used <= p.par ? 3 : used <= p.par + 2 ? 2 : 1);
export const unlockedTo = (c: Career) => {
  const i = c.stars.findIndex((s) => s === 0);
  return i < 0 ? LEVELS - 1 : i;
};
export const score = (c: Career) => c.stars.reduce((a, b) => a + b, 0) * 100;
export const sameFold = (a: Fold, b: Fold) => a.axis === b.axis && a.k === b.k && a.dir === b.dir;
