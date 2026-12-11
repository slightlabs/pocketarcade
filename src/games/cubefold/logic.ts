import { pick, shuffle } from '../shared/iq/rules';

/**
 * Cubefold: put the missing symbols on a net, the right way round, so it folds into a given cube.
 * Faces are printed on the side towards you and fold away from you.
 */
export type Vec = [number, number, number];
export interface Frame {
  /** Centre, and the face's right, up and outward directions. */
  c: Vec;
  r: Vec;
  u: Vec;
  n: Vec;
}
export interface Mark {
  /** Which symbol, 0 to 5. */
  s: number;
  /** Quarter turns clockwise. */
  k: number;
}

const NET_ART = [
  '.#../####/.#..', '#.../####/#...', '#.../####/.#..', '#.../####/..#.', '#.../####/...#', '.#../####/..#.',
  '##../.###/.#..', '##../.###/..#.', '##../.###/...#', '##../.##./..##', '###../..###',
];
/** A net's squares as [column, row]. */
export const NETS: [number, number][][] = NET_ART.map((art) => art.split('/').flatMap((row, y) => [...row].flatMap((ch, x): [number, number][] => (ch === '#' ? [[x, y]] : []))));

const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: Vec, p: number, b: Vec, q: number): Vec => add(mul(a, p), b, q);
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Where each square of a net is in space, folded by an angle: 0 is flat, a quarter turn a cube. */
export function fold(net: [number, number][], angle: number): Frame[] {
  const out: (Frame | null)[] = net.map(() => null);
  out[0] = { c: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const queue = [0];
  for (const i of queue) {
    const f = out[i]!;
    net.forEach(([x, y], j) => {
      if (out[j]) return;
      const dx = x - net[i]![0];
      const dy = y - net[i]![1];
      if (Math.abs(dx) + Math.abs(dy) !== 1) return;
      const d = dx ? mul(f.r, dx) : mul(f.u, -dy);
      const d2 = mix(d, cos, f.n, -sin);
      const n = mix(f.n, cos, d, sin);
      const c = add(add(f.c, d, 0.5), d2, 0.5);
      out[j] = dx ? { c, r: mul(d2, dx), u: f.u, n } : { c, r: f.r, u: mul(d2, -dy), n };
      queue.push(j);
    });
  }
  return out as Frame[];
}

export interface Face {
  n: Vec;
  up: Vec;
  s: number;
}
const round = (v: Vec): Vec => [Math.round(v[0]), Math.round(v[1]), Math.round(v[2])];
/** The cube a marked net folds into. */
export function cubeOf(net: [number, number][], marks: Mark[]): Face[] {
  return fold(net, Math.PI / 2).map((f, i) => {
    const { s, k } = marks[i]!;
    return { n: round(f.n), up: round(mul(k % 2 ? f.r : f.u, k < 2 ? 1 : -1)), s };
  });
}

type Mat = [Vec, Vec, Vec];
const apply = (m: Mat, v: Vec): Vec => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
/** All 24 ways to turn a cube. */
export const TURNS: Mat[] = (() => {
  const axes: Vec[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return axes.flatMap((a) => axes.filter((b) => dot(a, b) === 0).map((b): Mat => [a, b, cross(a, b)]));
})();
/** Turning a cube this way shows the three faces that were hidden. */
const FLIP: Mat = [[0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const turned = (cube: Face[], m: Mat): Face[] => cube.map((f) => ({ ...f, n: apply(m, f.n), up: apply(m, f.up) }));

/** The three faces in view, and which way is right and up on each. */
export const SIDES: Pick<Frame, 'n' | 'u' | 'r'>[] = [
  { n: [0, 0, 1], u: [0, 1, 0], r: [1, 0, 0] },
  { n: [1, 0, 0], u: [0, 1, 0], r: [0, 0, -1] },
  { n: [0, 1, 0], u: [0, 0, -1], r: [1, 0, 0] },
];
/** What can be seen of a cube: front, right and top. */
export function look(cube: Face[]): Mark[] {
  return SIDES.map(({ n, u, r }) => {
    const f = cube.find((q) => dot(q.n, n) === 1)!;
    const a = dot(f.up, u);
    const b = dot(f.up, r);
    return { s: f.s, k: a === 1 ? 0 : b === 1 ? 1 : a === -1 ? 2 : 3 };
  });
}
const key = (m: Mark[]) => m.map((q) => `${q.s}${q.k}`).join(' ');

export interface Puzzle {
  net: [number, number][];
  /** The whole answer, square by square. */
  marks: Mark[];
  missing: number[];
  /** One or two views of the cube. */
  views: Mark[][];
}
/** Could this net be the cube in the views? */
export function fits(p: Pick<Puzzle, 'net' | 'views'>, marks: Mark[]): boolean {
  const cube = cubeOf(p.net, marks);
  return TURNS.some((m) => {
    const c = turned(cube, m);
    return key(look(c)) === key(p.views[0]!) && (!p.views[1] || key(look(turned(c, FLIP))) === key(p.views[1]));
  });
}
/** Every way to fill the missing squares that folds into the cube. */
export function answers(p: Puzzle): Mark[][] {
  const out: Mark[][] = [];
  const syms = p.missing.map((i) => p.marks[i]!.s);
  const go = (at: number, left: number[], marks: Mark[]) => {
    if (at === p.missing.length) {
      if (fits(p, marks)) out.push(marks);
      return;
    }
    for (const s of left)
      for (let k = 0; k < 4; k++) {
        const next = [...marks];
        next[p.missing[at]!] = { s, k };
        go(at + 1, left.filter((q) => q !== s), next);
      }
  };
  go(0, syms, p.marks);
  return out;
}

export interface Band {
  missing: number;
  views: 1 | 2;
  /** How many of the nets to draw from, plainest first. */
  nets: number;
}
export function bandFor(level: number): Band {
  if (level < 4) return { missing: 1, views: 2, nets: 1 + level };
  if (level < 9) return { missing: 2, views: 2, nets: 6 };
  if (level < 14) return { missing: 2, views: 1, nets: 9 };
  if (level < 19) return { missing: 3, views: 2, nets: 11 };
  if (level < 24) return { missing: 4, views: 2, nets: 11 };
  return { missing: 5, views: 2, nets: 11 };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  for (;;) {
    const net = pick(rng, NETS.slice(0, b.nets));
    const marks = shuffle(rng, [0, 1, 2, 3, 4, 5]).map((s): Mark => ({ s, k: Math.floor(rng() * 4) }));
    const cube = turned(cubeOf(net, marks), pick(rng, TURNS));
    const views = [look(cube), look(turned(cube, FLIP))].slice(0, b.views);
    // With one view, only faces in view can be worked out, and at least one of those must be given:
    // three unknown faces round a corner could be turned any of three ways.
    const can = net.map((_, i) => i).filter((i) => b.views === 2 || views[0]!.some((q) => q.s === marks[i]!.s));
    const missing = shuffle(rng, can).slice(0, b.missing).sort((x, y) => x - y);
    const p = { net, marks, missing, views };
    // Two views show every face, so one known square settles the rest; only small searches are run.
    if (b.missing > 3 || answers(p).length === 1) return p;
  }
}

export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
