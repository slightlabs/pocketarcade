import { createRng } from '../shared/math';

/** Merchants sail up the chart; raiders show where they will strike; you have one turn to spoil it. */
export const C = 7;
export const R = 9;
export type Kind = 'cargo' | 'gun' | 'tug' | 'cruiser' | 'raider' | 'sniper' | 'brute';
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
export interface Ship {
  id: number;
  kind: Kind;
  at: number;
  hull: number;
  /** Where a raider will strike next, or -1. */
  dir: number;
  moved: boolean;
  acted: boolean;
}
export interface Level {
  seed: number;
  cargo: number;
  need: number;
  escorts: Kind[];
  rocks: number;
  /** Raiders that turn up each turn, read in order; then it repeats the last four. */
  waves: string[];
}
export const LEVELS: Level[] = [
  { seed: 1, cargo: 2, need: 1, escorts: ['gun', 'cruiser'], rocks: 2, waves: ['r', '', 'r', ''] },
  { seed: 2, cargo: 3, need: 2, escorts: ['gun', 'cruiser'], rocks: 3, waves: ['r', 'r', '', 'r'] },
  { seed: 3, cargo: 3, need: 2, escorts: ['gun', 'tug'], rocks: 3, waves: ['r', '', 'r', 'r'] },
  { seed: 4, cargo: 3, need: 2, escorts: ['gun', 'cruiser', 'tug'], rocks: 3, waves: ['rr', '', 'r', 'r'] },
  { seed: 5, cargo: 4, need: 3, escorts: ['gun', 'cruiser', 'tug'], rocks: 3, waves: ['r', 's', 'r', ''] },
  { seed: 6, cargo: 3, need: 2, escorts: ['gun', 'gun', 'tug'], rocks: 5, waves: ['rr', 's', '', 'r'] },
  { seed: 7, cargo: 4, need: 3, escorts: ['gun', 'cruiser', 'tug'], rocks: 4, waves: ['r', 'b', 'r', ''] },
  { seed: 8, cargo: 4, need: 3, escorts: ['cruiser', 'cruiser', 'tug'], rocks: 4, waves: ['rr', '', 's', 'r'] },
  { seed: 9, cargo: 4, need: 3, escorts: ['gun', 'cruiser', 'tug'], rocks: 5, waves: ['rs', 'r', '', 'rs'] },
  { seed: 10, cargo: 4, need: 3, escorts: ['gun', 'gun', 'cruiser'], rocks: 4, waves: ['b', 'r', 's', 'r'] },
  { seed: 11, cargo: 5, need: 4, escorts: ['gun', 'cruiser', 'tug'], rocks: 4, waves: ['rs', 'r', 'r', 's'] },
  { seed: 12, cargo: 5, need: 4, escorts: ['gun', 'cruiser', 'tug'], rocks: 4, waves: ['rs', 'r', '', 'b'] },
];
export const HULL: Record<Kind, number> = { cargo: 2, gun: 3, tug: 3, cruiser: 4, raider: 2, sniper: 1, brute: 4 };
export const SPEED: Record<Kind, number> = { cargo: 1, gun: 3, tug: 4, cruiser: 3, raider: 3, sniper: 3, brute: 2 };
export const isFoe = (k: Kind) => k === 'raider' || k === 'sniper' || k === 'brute';
export const isEscort = (k: Kind) => k === 'gun' || k === 'tug' || k === 'cruiser';
export interface State {
  ships: Ship[];
  rocks: boolean[];
  turn: number;
  saved: number;
  sunk: number;
  /** Raiders about to surface: kind and square. */
  coming: { kind: Kind; at: number }[];
  hits: { at: number; n: number }[];
  next: number;
  lv: Level;
  rng: () => number;
}
export const go = (at: number, d: number) => {
  const x = (at % C) + DIRS[d]![0];
  const y = Math.floor(at / C) + DIRS[d]![1];
  return x < 0 || x >= C || y < 0 || y >= R ? -1 : y * C + x;
};
export const shipAt = (s: State, at: number) => s.ships.find((o) => o.at === at);
export function create(level: number, seed = 1): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 733 + (seed - 1) * 7);
  const s: State = { ships: [], rocks: Array<boolean>(C * R).fill(false), turn: 1, saved: 0, sunk: 0, coming: [], hits: [], next: 1, lv, rng };
  const add = (kind: Kind, at: number) => s.ships.push({ id: s.next++, kind, at, hull: HULL[kind], dir: -1, moved: false, acted: false });
  // Merchants hold their lanes, two to a row, lanes kept clear of rocks.
  const lanes = [2, 4, 3, 1, 5].slice(0, lv.cargo);
  lanes.forEach((c, i) => add('cargo', (R - 1 - (i > 1 ? 0 : 1)) * C + c));
  lv.escorts.forEach((k, i) => add(k, (R - 4) * C + 2 + i));
  while (s.rocks.filter(Boolean).length < lv.rocks) {
    const at = Math.floor(rng() * C * (R - 4));
    if (!lanes.includes(at % C) || (lanes.length > 4 && at >= C && (at % C === 0 || at % C === 6))) s.rocks[at] = true;
  }
  call(s);
  surface(s);
  call(s);
  return s;
}
const wave = (s: State) => s.lv.waves[(s.turn - 1) % s.lv.waves.length]!;
/** Mark where the next raiders will come up: near the edges, ahead of the convoy. */
function call(s: State): void {
  s.coming = [];
  for (const c of wave(s)) {
    const open = Array.from({ length: C * R }, (_, at) => at).filter((at) => (at % C === 0 || at % C === C - 1 || at < C) && Math.floor(at / C) < R - 2 && !s.rocks[at] && !shipAt(s, at) && s.coming.every((o) => o.at !== at));
    s.coming.push({ kind: c === 'r' ? 'raider' : c === 's' ? 'sniper' : 'brute', at: open[Math.floor(s.rng() * open.length)]! });
  }
}
function surface(s: State): void {
  for (const o of s.coming) {
    const on = shipAt(s, o.at);
    // Sitting on the spot costs a point of hull, but keeps the raider away.
    if (on) hurt(s, on, 1);
    else s.ships.push({ id: s.next++, kind: o.kind, at: o.at, hull: HULL[o.kind], dir: -1, moved: false, acted: false });
  }
  for (const o of s.ships) if (isFoe(o.kind) && o.dir < 0) plot(s, o);
}
function hurt(s: State, o: Ship, n: number): void {
  if (n <= 0) return;
  o.hull -= n;
  s.hits.push({ at: o.at, n });
  if (o.hull > 0) return;
  s.ships = s.ships.filter((x) => x !== o);
  if (o.kind === 'cargo') s.sunk++;
}
/** Squares a ship can sail to, itself included. */
export function reach(s: State, o: Ship): number[] {
  const seen = new Map([[o.at, 0]]);
  for (const [at, d] of seen) if (d < SPEED[o.kind]) for (let k = 0; k < 4; k++) {
    const t = go(at, k);
    if (t >= 0 && !seen.has(t) && !s.rocks[t] && !shipAt(s, t)) seen.set(t, d + 1);
  }
  return [...seen.keys()];
}
/** The ship struck from a square in a direction: next door, or the first one in line for guns. */
export function struck(s: State, kind: Kind, at: number, d: number): Ship | undefined {
  const far = kind === 'gun' || kind === 'sniper';
  for (let t = go(at, d); t >= 0 && !s.rocks[t]; t = go(t, d)) {
    const o = shipAt(s, t);
    if (o || !far) return o;
  }
  return undefined;
}
function push(s: State, o: Ship, d: number): void {
  const t = go(o.at, d);
  if (t < 0) return;
  const other = shipAt(s, t);
  if (s.rocks[t]) hurt(s, o, 1);
  else if (other) {
    hurt(s, o, 1);
    hurt(s, other, 1);
  } else o.at = t;
}
export function sail(s: State, id: number, to: number): boolean {
  const o = s.ships.find((x) => x.id === id);
  if (!o || !isEscort(o.kind) || o.moved || o.acted || to === o.at || !reach(s, o).includes(to)) return false;
  o.at = to;
  o.moved = true;
  return true;
}
export function strike(s: State, id: number, d: number): boolean {
  const o = s.ships.find((x) => x.id === id);
  if (!o || !isEscort(o.kind) || o.acted) return false;
  const t = struck(s, o.kind, o.at, d);
  if (!t) return false;
  s.hits = [];
  o.acted = true;
  if (o.kind === 'cruiser') hurt(s, t, 2);
  else {
    if (o.kind === 'gun') hurt(s, t, 1);
    if (s.ships.includes(t)) push(s, t, d);
  }
  return true;
}
/** Every raider strikes where it aimed, from wherever it has been pushed to. */
export function volley(s: State): void {
  for (const o of [...s.ships]) if (isFoe(o.kind) && s.ships.includes(o) && o.dir >= 0) {
    const t = struck(s, o.kind, o.at, o.dir);
    if (t) hurt(s, t, o.kind === 'brute' ? 2 : 1);
    o.dir = -1;
  }
}
function plot(s: State, o: Ship): void {
  let best = { at: o.at, dir: -1, v: -Infinity };
  for (const at of reach(s, o)) for (let d = 0; d < 4; d++) {
    const was = o.at;
    o.at = at;
    const t = struck(s, o.kind, at, d);
    o.at = was;
    // Others already aiming at the same ship make it less tempting.
    const same = t ? s.ships.filter((x) => isFoe(x.kind) && x !== o && x.dir >= 0 && struck(s, x.kind, x.at, x.dir) === t).length : 0;
    const near = Math.min(20, ...s.ships.filter((x) => x.kind === 'cargo').map((x) => Math.abs((x.at % C) - (at % C)) + Math.abs(Math.floor(x.at / C) - Math.floor(at / C))));
    const v = (!t ? -near : t.kind === 'cargo' ? 20 - same * 4 : isEscort(t.kind) ? 8 - same * 4 : -20) + s.rng() * 2;
    if (v > best.v) best = { at, dir: t && !isFoe(t.kind) ? d : -1, v };
  }
  o.at = best.at;
  o.dir = best.dir;
}
export function endTurn(s: State): void {
  if (result(s)) return;
  s.hits = [];
  volley(s);
  // The leading merchants move first, so a column keeps together.
  for (const o of s.ships.filter((x) => x.kind === 'cargo').sort((a, b) => a.at - b.at)) {
    if (o.at < C) {
      s.ships = s.ships.filter((x) => x !== o);
      s.saved++;
    } else if (!shipAt(s, o.at - C) && !s.rocks[o.at - C]) o.at -= C;
  }
  s.turn++;
  for (const o of s.ships) {
    o.moved = o.acted = false;
    if (isFoe(o.kind)) plot(s, o);
  }
  surface(s);
  call(s);
}
export function result(s: State): { won: boolean; stars: number } | null {
  const left = s.ships.filter((o) => o.kind === 'cargo').length;
  if (left && s.sunk <= s.lv.cargo - s.lv.need) return null;
  const won = s.saved >= s.lv.need;
  return { won, stars: !won ? 0 : s.sunk ? 1 : s.ships.filter((o) => isEscort(o.kind)).length === s.lv.escorts.length ? 3 : 2 };
}
const copy = (s: State): State => ({ ...s, ships: s.ships.map((o) => ({ ...o })), hits: [] });
/** How things stand once the raiders have fired. */
function worth(s: State): number {
  const t = copy(s);
  volley(t);
  let v = 0;
  for (const o of t.ships) v += o.kind === 'cargo' ? 30 + o.hull * 14 : isEscort(o.kind) ? 8 + o.hull * 3 : -6 - o.hull * 3;
  for (const o of t.ships) if (isEscort(o.kind)) {
    const c = t.ships.filter((x) => x.kind === 'cargo');
    v -= Math.min(...c.map((x) => Math.abs((x.at % C) - (o.at % C)) + Math.abs(Math.floor(x.at / C) - 1 - Math.floor(o.at / C))), 9) * 0.2;
  }
  // Merchants need clear water ahead.
  for (const o of t.ships) if (o.kind === 'cargo' && o.at >= C && shipAt(t, o.at - C) && shipAt(t, o.at - C)!.kind !== 'cargo') v -= 4;
  return v;
}
/** Play the escorts' turn well: the best order and the best move for each. */
export function advise(s: State): [id: number, to: number, dir: number][] {
  const ids = s.ships.filter((o) => isEscort(o.kind)).map((o) => o.id);
  const orders = ids.length < 2 ? [ids] : ids.length < 3 ? [ids, [...ids].reverse()] : ids.flatMap((a) => ids.flatMap((b) => ids.flatMap((c) => (a !== b && b !== c && a !== c ? [[a, b, c]] : []))));
  let best: [number, number, number][] = [];
  let top = -Infinity;
  for (const order of orders) {
    let t = copy(s);
    const plan: [number, number, number][] = [];
    for (const id of order) {
      const me = t.ships.find((o) => o.id === id);
      if (!me) continue;
      let pick = { v: -Infinity, to: me.at, dir: -1, t };
      for (const to of reach(t, me)) for (let d = -1; d < 4; d++) {
        const u = copy(t);
        if (to !== me.at) sail(u, id, to);
        if (d >= 0 && !strike(u, id, d)) continue;
        const v = worth(u);
        if (v > pick.v) pick = { v, to, dir: d, t: u };
      }
      plan.push([id, pick.to, pick.dir]);
      t = pick.t;
    }
    const v = worth(t);
    if (v > top) {
      top = v;
      best = plan;
    }
  }
  return best;
}
