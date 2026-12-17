import { createRng } from '../shared/math';

/** A wildfire that follows strict rules, so you can plan: clear breaks, douse flames, save the houses. */
export interface Level {
  seed: number;
  wood: number;
  houses: number;
  fires: number;
  /** Work you can do each turn. */
  work: number;
  /** Strongest wind, 0–2, and how often it turns. */
  wind: number;
  turny: number;
  /** Turns the fire has had before you arrive. */
  lead: number;
  /** Water and rock on the map. */
  wet: number;
  /** Houses you may lose and still win. */
  may: number;
  /** Turns between water planes; 0 for none. */
  plane: number;
}
export const LEVELS: Level[] = [
  { seed: 3, wood: 0.35, houses: 4, fires: 1, work: 4, wind: 0, turny: 0, lead: 2, wet: 0.08, may: 1, plane: 0 },
  { seed: 12, wood: 0.4, houses: 5, fires: 1, work: 4, wind: 1, turny: 0, lead: 2, wet: 0.06, may: 1, plane: 0 },
  { seed: 2, wood: 0.45, houses: 5, fires: 1, work: 4, wind: 1, turny: 0.3, lead: 2, wet: 0.05, may: 1, plane: 4 },
  { seed: 4, wood: 0.5, houses: 6, fires: 2, work: 5, wind: 1, turny: 0.2, lead: 2, wet: 0.08, may: 2, plane: 4 },
  { seed: 7, wood: 0.3, houses: 6, fires: 1, work: 4, wind: 2, turny: 0.2, lead: 2, wet: 0.06, may: 2, plane: 4 },
  { seed: 5, wood: 0.6, houses: 6, fires: 2, work: 5, wind: 1, turny: 0.4, lead: 2, wet: 0.06, may: 2, plane: 3 },
  { seed: 4, wood: 0.45, houses: 7, fires: 2, work: 5, wind: 2, turny: 0.2, lead: 2, wet: 0.1, may: 2, plane: 4 },
  { seed: 8, wood: 0.55, houses: 7, fires: 2, work: 5, wind: 2, turny: 0.5, lead: 2, wet: 0.08, may: 3, plane: 3 },
  { seed: 16, wood: 0.5, houses: 8, fires: 3, work: 6, wind: 1, turny: 0.3, lead: 2, wet: 0.06, may: 3, plane: 3 },
  { seed: 2, wood: 0.65, houses: 8, fires: 2, work: 5, wind: 2, turny: 0.3, lead: 2, wet: 0.08, may: 3, plane: 3 },
  { seed: 11, wood: 0.5, houses: 9, fires: 3, work: 6, wind: 2, turny: 0.4, lead: 2, wet: 0.08, may: 3, plane: 3 },
  { seed: 17, wood: 0.6, houses: 10, fires: 3, work: 6, wind: 2, turny: 0.6, lead: 2, wet: 0.06, may: 3, plane: 2 },
];
export const N = 9;
export const GRASS = 0;
export const TREE = 1;
export const HOUSE = 2;
export const WATER = 3;
export const ROCK = 4;
export const BARE = 5;
export const ASH = 6;
/** Heat needed to catch fire, and turns it burns. */
const CATCH = [2, 3, 4];
const BURN = [1, 3, 3];
export const COST = { dig: [1, 2], douse: 3, plane: 2 };
/** Up, right, down, left. */
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
export interface Wind {
  dir: number;
  force: number;
}
export interface State {
  land: Uint8Array;
  /** Turns each square will go on burning. */
  fire: Uint8Array;
  heat: Uint8Array;
  winds: Wind[];
  turn: number;
  work: number;
  /** Turns until the plane is ready. */
  plane: number;
  houses: number;
  trees: number;
  lv: Level;
}

const step = (c: number, d: number, k = 1) => {
  const x = (c % N) + DIRS[d]![0] * k;
  const y = Math.floor(c / N) + DIRS[d]![1] * k;
  return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
};

export function create(level: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 7919);
  const land = new Uint8Array(N * N);
  for (let c = 0; c < land.length; c++) land[c] = rng() < lv.wood ? TREE : GRASS;
  for (let k = 0; k < Math.round(lv.wet * 81); k++) land[Math.floor(rng() * 81)] = rng() < 0.6 ? WATER : ROCK;
  // Fires start away from the houses, which stand in small groups.
  const fires: number[] = [];
  while (fires.length < lv.fires) {
    const c = Math.floor(rng() * 81);
    if (land[c]! < 2 && fires.every((f) => apart(f, c) > 3)) fires.push(c);
  }
  let left = lv.houses;
  for (let tries = 0; left > 0 && tries < 4000; tries++) {
    const c = Math.floor(rng() * 81);
    if (land[c]! >= 2 || fires.some((f) => apart(f, c) < (tries < 2000 ? 5 : 4))) continue;
    const near = [0, 1, 2, 3].some((d) => land[step(c, d)] === HOUSE);
    if (!near && rng() < 0.75 && land.includes(HOUSE)) continue;
    land[c] = HOUSE;
    left--;
  }
  const winds: Wind[] = [];
  let dir = Math.floor(rng() * 4);
  for (let k = 0; k < 60; k++) {
    if (rng() < lv.turny) dir = (dir + (rng() < 0.5 ? 1 : 3)) % 4;
    winds.push({ dir, force: lv.wind ? Math.max(1, Math.round(rng() * lv.wind + 0.3)) : 0 });
    if (winds[k]!.force > lv.wind) winds[k]!.force = lv.wind;
  }
  const fire = new Uint8Array(81);
  for (const f of fires) {
    land[f] = TREE;
    fire[f] = BURN[TREE]!;
  }
  const s: State = { land, fire, heat: new Uint8Array(81), winds, turn: 0, work: lv.work, plane: lv.plane ? lv.lead + 2 : 0, houses: 0, trees: 0, lv };
  for (let k = 0; k < lv.lead; k++) endTurn(s);
  s.houses = land.filter((v) => v === HOUSE).length;
  s.trees = land.filter((v) => v === TREE).length;
  return s;
}
const apart = (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N));
export const burning = (s: State) => s.fire.some((f) => f > 0);
export const standing = (s: State, kind = HOUSE) => s.land.reduce((a, v, c) => a + (v === kind && !s.fire[c] ? 1 : 0), 0);

/** Heat that will arrive at every square this turn. */
export function warming(s: State, wind = s.winds[s.turn % s.winds.length]!): Uint8Array {
  const out = new Uint8Array(81);
  const add = (c: number, h: number) => {
    if (c >= 0) out[c]! += h;
  };
  for (let c = 0; c < 81; c++) if (s.fire[c]) for (let d = 0; d < 4; d++) {
    const turn = (d - wind.dir + 4) % 4;
    const f = wind.force;
    // With the wind, across it, and against it.
    add(step(c, d), f === 0 ? 2 : turn === 0 ? 2 + f : turn === 2 ? (f === 1 ? 1 : 0) : f === 1 ? 2 : 1);
    // Strong wind throws sparks over a one-square gap.
    if (f === 2 && turn === 0) add(step(c, d, 2), 2);
  }
  return out;
}
/** Squares that will catch fire when this turn ends. */
export function doomed(s: State): number[] {
  const w = warming(s);
  return Array.from({ length: 81 }, (_, c) => c).filter((c) => s.land[c]! <= HOUSE && !s.fire[c] && w[c]! > 0 && s.heat[c]! + w[c]! >= CATCH[s.land[c]!]!);
}
export function endTurn(s: State): void {
  const w = warming(s);
  const lit = doomed(s);
  for (let c = 0; c < 81; c++) {
    if (s.fire[c] && !--s.fire[c]!) s.land[c] = ASH;
    s.heat[c] = w[c] ? Math.min(9, s.heat[c]! + w[c]!) : Math.max(0, s.heat[c]! - 1);
  }
  for (const c of lit) s.fire[c] = BURN[s.land[c]!]!;
  s.turn++;
  s.work = s.lv.work;
  s.plane = Math.max(0, s.plane - 1);
}
export type Job = 'dig' | 'douse' | 'plane';
export function cost(s: State, job: Job, c: number): number | null {
  if (job === 'douse') return s.fire[c] ? COST.douse : null;
  if (job === 'dig') return !s.fire[c] && s.land[c]! <= TREE ? COST.dig[s.land[c]!]! : null;
  return s.lv.plane && s.plane === 0 ? COST.plane : null;
}
export function work(s: State, job: Job, c: number): boolean {
  const n = cost(s, job, c);
  if (n === null || n > s.work) return false;
  s.work -= n;
  if (job === 'dig') s.land[c] = BARE;
  else if (job === 'douse') {
    s.fire[c] = 0;
    s.heat[c] = 0;
  } else {
    // A plane soaks a cross of five squares: fires go out and the rest is cooled well down.
    for (const t of [c, ...[0, 1, 2, 3].map((d) => step(c, d))]) if (t >= 0) {
      s.fire[t] = 0;
      s.heat[t] = 0;
    }
    s.plane = s.lv.plane;
  }
  return true;
}
const copy = (s: State): State => ({ ...s, land: s.land.slice(), fire: s.fire.slice(), heat: s.heat.slice() });
/** What would be lost if nothing more were done. */
export function outlook(s: State): number {
  const t = copy(s);
  for (let k = 0; k < 30 && burning(t); k++) endTurn(t);
  return (s.houses - standing(t)) * 30 + (s.trees - standing(t, TREE)) * 0.6 + t.land.filter((v) => v === ASH).length * 0.5;
}
/** The most useful job now, judged by playing the fire forward. */
export function advise(s: State): [Job, number] | null {
  const now = outlook(s);
  const run = copy(s);
  const reach = new Set<number>();
  for (let k = 0; k < 7 && burning(run); k++) {
    for (const c of doomed(run)) reach.add(c);
    endTurn(run);
  }
  let best: [Job, number] | null = null;
  let top = 0.05;
  for (let c = 0; c < 81; c++) for (const job of ['douse', 'dig', 'plane'] as const) {
    if (job === 'dig' && !reach.has(c)) continue;
    const n = cost(s, job, c);
    if (n === null || n > s.work) continue;
    const t = copy(s);
    work(t, job, c);
    const v = (now - outlook(t)) / n;
    if (v > top) {
      top = v;
      best = [job, c];
    }
  }
  return best;
}
export function result(s: State): { won: boolean; lost: number; stars: number } | null {
  const lost = s.houses - s.land.filter((v) => v === HOUSE).length;
  const going = s.land.reduce((a, v, c) => a + (v === HOUSE && s.fire[c] ? 1 : 0), 0);
  if (lost + going > s.lv.may) return { won: false, lost: lost + going, stars: 0 };
  if (burning(s)) return null;
  return { won: true, lost, stars: lost === 0 ? (standing(s, TREE) >= s.trees * 0.4 ? 3 : 2) : lost <= s.lv.may / 2 ? 2 : 1 };
}
