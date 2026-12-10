/**
 * Ridgecall: carry a radio signal over the hills.
 *
 * - The map is a grid of heights. A station sends the signal; villages need it.
 * - Tap land to put up a relay mast. Two masts link when they are within range
 *   and the line between their tips clears the ground in between (line of
 *   sight over the terrain). Forest adds height and can't be built on; water
 *   can't be built on but never blocks.
 * - Villages only receive: the signal has to reach each one from the station
 *   through relays. Connect every village with as few relays as you can.
 * - Every map is generated from a seed and kept only if a solver connects it,
 *   which also sets its par.
 */

export const COLS = 9;
export const ROWS = 11;
/** Mast heights above the ground. */
export const MAST = { station: 2.2, relay: 1.6, village: 0.6 } as const;

export type Kind = 'land' | 'water' | 'forest';
export interface MapDef {
  height: number[];
  kind: Kind[];
  station: number;
  villages: number[];
  range: number;
  /** Relays the best plan found needs. */
  par: number;
  /** One plan that works (for hints and tests). */
  plan: number[];
}

export interface Region {
  name: 'meadow' | 'coast' | 'highland' | 'forest' | 'peaks';
  villages: [number, number];
  range: number;
  rugged: number;
  forest: number;
  water: number;
}
export const REGIONS: Region[] = [
  { name: 'meadow', villages: [2, 3], range: 4.6, rugged: 0.8, forest: 0, water: 0.08 },
  { name: 'coast', villages: [3, 4], range: 4.3, rugged: 1, forest: 0.04, water: 0.3 },
  { name: 'highland', villages: [3, 5], range: 4.1, rugged: 1.35, forest: 0.05, water: 0.08 },
  { name: 'forest', villages: [4, 5], range: 3.9, rugged: 1.15, forest: 0.18, water: 0.1 },
  { name: 'peaks', villages: [4, 6], range: 3.7, rugged: 1.7, forest: 0.08, water: 0.12 },
];
export const MAPS_PER_REGION = 6;
export const MAP_COUNT = REGIONS.length * MAPS_PER_REGION;

const cx = (i: number) => (i % COLS) + 0.5;
const cy = (i: number) => Math.floor(i / COLS) + 0.5;
export const dist = (a: number, b: number) => Math.hypot(cx(a) - cx(b), cy(a) - cy(b));

/** Ground height at any point (bilinear between cell centres), forest counted as taller. */
export function groundAt(m: Pick<MapDef, 'height' | 'kind'>, x: number, y: number): number {
  const fx = Math.min(COLS - 1, Math.max(0, x - 0.5));
  const fy = Math.min(ROWS - 1, Math.max(0, y - 0.5));
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(COLS - 1, x0 + 1);
  const y1 = Math.min(ROWS - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const h = (c: number, r: number) => {
    const i = r * COLS + c;
    return m.height[i]! + (m.kind[i] === 'forest' ? 1.1 : 0);
  };
  return (h(x0, y0) * (1 - tx) + h(x1, y0) * tx) * (1 - ty) + (h(x0, y1) * (1 - tx) + h(x1, y1) * tx) * ty;
}

const mastOf = (m: Pick<MapDef, 'station' | 'villages'>, i: number) => (i === m.station ? MAST.station : m.villages.includes(i) ? MAST.village : MAST.relay);

/** Do masts at cells a and b see each other over the ground? */
export function sees(m: Pick<MapDef, 'height' | 'kind' | 'station' | 'villages' | 'range'>, a: number, b: number): boolean {
  if (a === b || dist(a, b) > m.range + 1e-9) return false;
  const ha = m.height[a]! + mastOf(m, a);
  const hb = m.height[b]! + mastOf(m, b);
  const steps = Math.ceil(dist(a, b) * 5);
  for (let k = 1; k < steps; k++) {
    const t = k / steps;
    // Skip the ground right under each mast.
    if (t < 0.12 || t > 0.88) continue;
    const g = groundAt(m, cx(a) + (cx(b) - cx(a)) * t, cy(a) + (cy(b) - cy(a)) * t);
    if (g > ha + (hb - ha) * t) return false;
  }
  return true;
}

/** Where the signal reaches: the station, relays and villages linked to it. */
export function reach(m: MapDef, relays: number[]): Set<number> {
  const on = new Set([m.station]);
  const queue = [m.station];
  while (queue.length) {
    const a = queue.shift()!;
    // Villages receive but don't pass the signal on.
    if (a !== m.station && m.villages.includes(a)) continue;
    for (const b of [...relays, ...m.villages]) if (!on.has(b) && sees(m, a, b)) {
      on.add(b);
      queue.push(b);
    }
  }
  return on;
}

export const connected = (m: MapDef, relays: number[]) => {
  const on = reach(m, relays);
  return m.villages.filter((v) => on.has(v)).length;
};
export const buildable = (m: Pick<MapDef, 'kind' | 'station' | 'villages'>, i: number) => m.kind[i] === 'land' && i !== m.station && !m.villages.includes(i);

/** Greedy planner: add the relay that links the most new villages, else opens the most new ground. */
export function plan(m: MapDef, limit = 9): number[] | null {
  const relays: number[] = [];
  const cells = m.height.map((_, i) => i).filter((i) => buildable(m, i));
  for (let step = 0; step < limit; step++) {
    const on = reach(m, relays);
    if (m.villages.every((v) => on.has(v))) return relays;
    const live = [...on].filter((a) => a === m.station || !m.villages.includes(a));
    let best = -1;
    let bestScore = -1;
    for (const c of cells) {
      if (on.has(c) || !live.some((a) => sees(m, a, c))) continue;
      const trial = { ...m, villages: m.villages };
      const newVillages = m.villages.filter((v) => !on.has(v) && sees(trial, c, v)).length;
      // How much unseen ground this mast would look over, and how close it gets to the missing villages.
      let fresh = 0;
      for (const d of cells) if (!on.has(d) && sees(m, c, d)) fresh++;
      const near = Math.min(...m.villages.filter((v) => !on.has(v)).map((v) => dist(c, v)));
      const score = newVillages * 1000 + fresh * 3 - near * 8;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best < 0) return null;
    relays.push(best);
  }
  const on = reach(m, relays);
  return m.villages.every((v) => on.has(v)) ? relays : null;
}

/** Drop any relay the plan doesn't need. */
function prune(m: MapDef, relays: number[]): number[] {
  let out = [...relays];
  for (const r of relays) {
    const without = out.filter((x) => x !== r);
    if (connected(m, without) === m.villages.length) out = without;
  }
  return out;
}

/** Smooth hills: a few round bumps over a gentle tilt. */
function terrain(rng: () => number, rugged: number): number[] {
  const bumps = Array.from({ length: 5 + Math.floor(rng() * 3) }, () => ({ x: rng() * COLS, y: rng() * ROWS, h: (1.5 + rng() * 3.2) * rugged, r: 1.4 + rng() * 2 }));
  const tilt = rng() * 0.12;
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    let h = 0.8 + cy(i) * tilt;
    for (const b of bumps) h += b.h * Math.exp(-((cx(i) - b.x) ** 2 + (cy(i) - b.y) ** 2) / (2 * b.r * b.r));
    return Math.round(h * 10) / 10;
  });
}

export function generateMap(region: Region, rng: () => number): MapDef {
  for (let tries = 0; ; tries++) {
    const height = terrain(rng, region.rugged);
    const sorted = [...height].sort((a, b) => a - b);
    const sea = sorted[Math.floor(sorted.length * region.water)]!;
    const kind: Kind[] = height.map((h) => (h <= sea && region.water > 0 ? 'water' : rng() < region.forest ? 'forest' : 'land'));
    // The station on a low edge cell of the bottom row; villages scattered, apart from it and each other.
    const bottom = Array.from({ length: COLS }, (_, c) => (ROWS - 1) * COLS + c).filter((i) => kind[i] === 'land');
    if (!bottom.length) continue;
    const station = bottom[Math.floor(rng() * bottom.length)]!;
    const want = region.villages[0] + Math.floor(rng() * (region.villages[1] - region.villages[0] + 1));
    const villages: number[] = [];
    for (let k = 0; k < 200 && villages.length < want; k++) {
      const v = Math.floor(rng() * COLS * ROWS);
      if (kind[v] !== 'land' || v === station || dist(v, station) < 4 || villages.some((u) => dist(u, v) < 2.5)) continue;
      villages.push(v);
    }
    if (villages.length < want) continue;
    const m: MapDef = { height, kind, station, villages, range: region.range, par: 0, plan: [] };
    // Not too easy: the station alone mustn't already reach a village.
    if (villages.some((v) => sees(m, station, v))) continue;
    const p = plan(m);
    if (!p) continue;
    const best = prune(m, p);
    if (best.length < 2 || best.length > 8) continue;
    m.plan = best;
    m.par = best.length;
    return m;
  }
}

export const mapSeed = (k: number) => 4201 + k * 37;
export const regionOf = (k: number) => REGIONS[Math.floor(k / MAPS_PER_REGION)]!;
/** Relays allowed on a map: par plus some room to experiment. */
export const budget = (m: MapDef) => m.par + 3;
/** Stars: at or under par is three, one over is two, any connection is one. */
export const starsFor = (used: number, par: number) => (used <= par ? 3 : used === par + 1 ? 2 : 1);
