import { pick } from '../shared/iq/rules';

/** Slicewise: set a blade so that the face it cuts from a solid matches an outline. */
export type P3 = [number, number, number];
export type P2 = [number, number];
export type Shape = 'cube' | 'box' | 'prism' | 'pyramid' | 'hex' | 'cylinder' | 'cone' | 'octa' | 'tetra';

const ring = (n: number, r: number, y: number): P3[] => Array.from({ length: n }, (_, i): P3 => [r * Math.cos(((i + 0.5) * 2 * Math.PI) / n), y, r * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]);
const brick = (x: number, y: number, z: number): P3[] => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c): P3 => [a * x, b * y, c * z])));
export const SOLIDS: Record<Shape, P3[]> = {
  cube: brick(0.75, 0.75, 0.75),
  box: brick(0.95, 0.55, 0.6),
  prism: [...ring(3, 1, -0.8), ...ring(3, 1, 0.8)],
  pyramid: [...ring(4, 1.2, -0.75), [0, 0.95, 0]],
  hex: [...ring(6, 0.85, -0.75), ...ring(6, 0.85, 0.75)],
  cylinder: [...ring(24, 0.75, -0.85), ...ring(24, 0.75, 0.85)],
  cone: [...ring(24, 1, -0.8), [0, 1, 0]],
  octa: [[1.1, 0, 0], [-1.1, 0, 0], [0, 1.1, 0], [0, -1.1, 0], [0, 0, 1.1], [0, 0, -1.1]],
  tetra: [[0.8, 0.8, 0.8], [0.8, -0.8, -0.8], [-0.8, 0.8, -0.8], [-0.8, -0.8, 0.8]],
};

/** How the blade is set, in steps. */
export interface Blade {
  /** 0 is flat, 6 upright. */
  tilt: number;
  /** Which way it leans, in twelfths of a circle. */
  turn: number;
  /** -3 to 3. */
  lift: number;
}
export type Knob = keyof Blade;
export const LIMIT: Record<Knob, [number, number]> = { tilt: [0, 6], turn: [0, 11], lift: [-3, 3] };
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The blade's outward direction, two directions along it, and how far it is from the middle. */
export function plane(b: Blade): { n: P3; u: P3; v: P3; d: number } {
  const t = (b.tilt * Math.PI) / 12;
  const f = (b.turn * Math.PI) / 6;
  const n: P3 = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)];
  const u: P3 = [-Math.sin(f), 0, Math.cos(f)];
  return { n, u, v: cross(n, u), d: b.lift * 0.2 };
}

/** The outside of a set of points, in order round it. */
export function hull(pts: P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => {
    const out: P2[] = [];
    for (const q of list) {
      for (;;) {
        const b = out[out.length - 1];
        const a = out[out.length - 2];
        if (!a || !b || (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-6) break;
        out.pop();
      }
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.reverse())];
}

/** The face a blade cuts, in the blade's own directions. */
export function section(solid: P3[], b: Blade): P2[] {
  const { n, u, v, d } = plane(b);
  const on: P2[] = [];
  const side = solid.map((p) => dot(p, n) - d);
  const add = (p: P3) => on.push([dot(p, u), dot(p, v)]);
  solid.forEach((p, i) => {
    if (Math.abs(side[i]!) < 1e-6) add(p);
    for (let j = 0; j < i; j++) {
      if (side[i]! * side[j]! >= -1e-9) continue;
      const k = side[i]! / (side[i]! - side[j]!);
      const q = solid[j]!;
      add([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]);
    }
  });
  return on.length < 3 ? [] : hull(on);
}

export function area(p: P2[]): number {
  return p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length]![1] - a[1] * p[(i + 1) % p.length]![0], 0) / 2;
}
export function middle(p: P2[]): P2 {
  const a = area(p) * 6;
  let x = 0;
  let y = 0;
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length]!;
    const k = q[0] * r[1] - q[1] * r[0];
    x += (q[0] + r[0]) * k;
    y += (q[1] + r[1]) * k;
  });
  return [x / a, y / a];
}
const RAYS = 120;
/** How far the edge is from the middle, all the way round. */
function reach(p: P2[]): number[] {
  const m = middle(p);
  return Array.from({ length: RAYS }, (_, i) => {
    const a = (i * 2 * Math.PI) / RAYS;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = 0;
    p.forEach((q, k) => {
      const r = p[(k + 1) % p.length]!;
      const ex = r[0] - q[0];
      const ey = r[1] - q[1];
      const det = ex * dy - ey * dx;
      if (Math.abs(det) < 1e-9) return;
      const qx = q[0] - m[0];
      const qy = q[1] - m[1];
      const t = (ex * qy - ey * qx) / det;
      const s = (dx * qy - dy * qx) / det;
      if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
    });
    return best;
  });
}
/** Are two faces the same shape and size, however they are turned? */
export function same(a: P2[], b: P2[]): boolean {
  if (a.length < 3 || b.length < 3) return false;
  const x = reach(a);
  const y = reach(b);
  const mean = x.reduce((s, q) => s + q, 0) / RAYS;
  for (const mirror of [1, -1])
    for (let k = 0; k < RAYS; k++) {
      let off = 0;
      for (let i = 0; i < RAYS; i++) off += Math.abs(x[i]! - y[(mirror * i + k + RAYS) % RAYS]!);
      if (off / RAYS < mean * 0.04) return true;
    }
  return false;
}

/** The faces of a solid, each a list of corners in order. */
export function facesOf(solid: P3[]): P3[][] {
  const seen = new Set<string>();
  const out: P3[][] = [];
  for (let i = 0; i < solid.length; i++)
    for (let j = 0; j < solid.length; j++)
      for (let k = j + 1; k < solid.length; k++) {
        if (i === j || i === k || i > j) continue;
        const a = solid[i]!;
        const n = cross(sub(solid[j]!, a), sub(solid[k]!, a));
        const len = Math.hypot(...n);
        if (len < 1e-6) continue;
        const side = solid.map((p) => dot(sub(p, a), n) / len);
        const lo = Math.min(...side);
        const hi = Math.max(...side);
        if (lo < -1e-6 && hi > 1e-6) continue;
        const on = solid.map((_, q) => q).filter((q) => Math.abs(side[q]!) < 1e-6);
        const key = on.join();
        if (seen.has(key)) continue;
        seen.add(key);
        // Order the corners round the face, seen from outside.
        const o = (hi > 1e-6 ? n.map((q) => -q / len) : n.map((q) => q / len)) as P3;
        const u = sub(solid[on[1]!]!, solid[on[0]!]!);
        const v = cross(o, u);
        const c = [0, 1, 2].map((q) => on.reduce((s, r) => s + solid[r]![q]!, 0) / on.length) as P3;
        const ang = (q: number) => Math.atan2(dot(sub(solid[q]!, c), v), dot(sub(solid[q]!, c), u) * Math.hypot(...v) / Math.hypot(...u));
        out.push(on.sort((p, q) => ang(p) - ang(q)).map((q) => solid[q]!));
      }
  return out;
}

export interface Puzzle {
  shape: Shape;
  knobs: Knob[];
  answer: Blade;
  start: Blade;
  target: P2[];
}
export function knobsFor(level: number): Knob[] {
  return level < 4 ? ['tilt'] : level < 10 ? ['tilt', 'lift'] : ['tilt', 'turn', 'lift'];
}
const ORDER: Shape[] = ['cube', 'cylinder', 'box', 'prism', 'pyramid', 'cone', 'hex', 'octa', 'tetra'];
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const knobs = knobsFor(level);
  for (;;) {
    const open = Math.min(ORDER.length, 2 + Math.floor(level / 2.5));
    const shape = level < 2 ? ORDER[level]! : pick(rng, ORDER.slice(level > 14 ? 3 : 0, open));
    const int = (k: Knob) => LIMIT[k][0] + Math.floor(rng() * (LIMIT[k][1] - LIMIT[k][0] + 1));
    const answer: Blade = { tilt: pick(rng, [2, 3, 4, 5, 6]), turn: knobs.includes('turn') ? int('turn') : 0, lift: knobs.includes('lift') ? int('lift') : 0 };
    const start: Blade = { tilt: 0, turn: 0, lift: 0 };
    const solid = SOLIDS[shape];
    const target = section(solid, answer);
    if (target.length < 3 || area(target) < 0.35 || same(target, section(solid, start))) continue;
    // With every knob free, the other knobs left alone shouldn't do.
    if (level > 5 && [1, 2, 3, 4, 5, 6].some((tilt) => same(target, section(solid, { ...start, tilt })))) continue;
    return { shape, knobs, answer, start, target };
  }
}

export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
