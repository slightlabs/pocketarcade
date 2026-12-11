import { pick } from '../shared/iq/rules';

/** Field Day: fence a farm into rectangles, each as big as the number on its sign. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Puzzle {
  w: number;
  h: number;
  /** Signs, by square. */
  signs: Map<number, number>;
  /** One way to do it. */
  answer: Rect[];
}
export const area = (r: Rect) => r.w * r.h;
export const inside = (r: Rect, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
export const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** The rectangle with these two corners. */
export const between = (w: number, a: number, b: number): Rect => {
  const [ax, ay, bx, by] = [a % w, Math.floor(a / w), b % w, Math.floor(b / w)];
  return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(ax - bx) + 1, h: Math.abs(ay - by) + 1 };
};
export function signsIn(p: Puzzle, r: Rect): number[] {
  return [...p.signs].filter(([c]) => inside(r, c % p.w, Math.floor(c / p.w))).map(([, n]) => n);
}
/** Is this a good field: one sign, and the right size? */
export function good(p: Puzzle, r: Rect): boolean {
  const s = signsIn(p, r);
  return s.length === 1 && s[0] === area(r);
}
export const full = (p: Puzzle, fields: Rect[]) => fields.reduce((n, r) => n + area(r), 0) === p.w * p.h;

export interface Band {
  w: number;
  h: number;
  /** Largest field. */
  most: number;
}
export function bandFor(level: number): Band {
  if (level < 3) return { w: 4, h: 4, most: 6 };
  if (level < 8) return { w: 5, h: 5, most: 10 };
  if (level < 14) return { w: 6, h: 6, most: 15 };
  if (level < 21) return { w: 7, h: 7, most: 21 };
  return { w: 7, h: 8, most: 30 };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const answer: Rect[] = [];
  const split = (r: Rect) => {
    const cuts: [Rect, Rect][] = [];
    for (let i = 1; i < r.w; i++) cuts.push([{ ...r, w: i }, { ...r, x: r.x + i, w: r.w - i }]);
    for (let i = 1; i < r.h; i++) cuts.push([{ ...r, h: i }, { ...r, y: r.y + i, h: r.h - i }]);
    const ok = cuts.filter(([p, q]) => Math.min(area(p), area(q)) >= (level < 8 ? 2 : 4));
    // Long thin strips teach little, so they are cut up more often.
    const thin = Math.min(r.w, r.h) === 1 && area(r) > 4;
    const stop = area(r) <= b.most && !thin && rng() < 0.35 + (area(r) < b.most / 2 ? 0.4 : 0);
    if (!ok.length || stop) {
      answer.push(r);
      return;
    }
    const [p, q] = pick(rng, ok);
    split(p);
    split(q);
  };
  split({ x: 0, y: 0, w: b.w, h: b.h });
  if (answer.length < 4) return makePuzzle(rng, level);
  const signs = new Map(answer.map((r) => [(r.y + Math.floor(rng() * r.h)) * b.w + r.x + Math.floor(rng() * r.w), area(r)]));
  return { w: b.w, h: b.h, signs, answer };
}
