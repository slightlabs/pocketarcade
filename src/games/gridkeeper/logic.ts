import { createRng } from '../shared/math';

/** Keep the lights on: match changing demand with plants that each have their own habits. */
export interface Level {
  seed: number;
  days: number;
  /** Highest power of each plant; 0 means you don't have it. */
  coal: number;
  gas: number;
  hydro: number;
  wind: number;
  sun: number;
  /** Battery size. */
  store: number;
  /** Average demand. */
  need: number;
  /** Money to finish with, and blackouts allowed. */
  goal: number;
  dark: number;
  /** A plant that breaks down: which, when, and for how many turns. */
  fault?: ['coal' | 'gas' | 'hydro', number, number];
}
export const LEVELS: Level[] = [
  { seed: 1, days: 1, coal: 80, gas: 60, hydro: 0, wind: 0, sun: 0, store: 0, need: 80, goal: 100, dark: 1 },
  { seed: 2, days: 1, coal: 80, gas: 50, hydro: 0, wind: 40, sun: 0, store: 0, need: 85, goal: 140, dark: 1 },
  { seed: 3, days: 2, coal: 80, gas: 40, hydro: 50, wind: 0, sun: 0, store: 0, need: 90, goal: 250, dark: 1 },
  { seed: 4, days: 2, coal: 70, gas: 50, hydro: 0, wind: 30, sun: 60, store: 40, need: 90, goal: 270, dark: 1 },
  { seed: 5, days: 2, coal: 90, gas: 60, hydro: 70, wind: 40, sun: 0, store: 0, need: 100, goal: 330, dark: 1, fault: ['coal', 6, 4] },
  { seed: 6, days: 2, coal: 0, gas: 80, hydro: 60, wind: 70, sun: 50, store: 60, need: 95, goal: 400, dark: 1 },
  { seed: 7, days: 3, coal: 80, gas: 50, hydro: 50, wind: 60, sun: 40, store: 40, need: 110, goal: 560, dark: 2 },
  { seed: 8, days: 2, coal: 120, gas: 30, hydro: 40, wind: 50, sun: 0, store: 60, need: 115, goal: 390, dark: 1 },
  { seed: 9, days: 3, coal: 90, gas: 50, hydro: 50, wind: 60, sun: 60, store: 60, need: 120, goal: 680, dark: 2, fault: ['gas', 9, 5] },
  { seed: 10, days: 3, coal: 0, gas: 70, hydro: 70, wind: 110, sun: 80, store: 120, need: 110, goal: 520, dark: 2 },
  { seed: 11, days: 3, coal: 100, gas: 40, hydro: 60, wind: 80, sun: 60, store: 80, need: 130, goal: 660, dark: 2, fault: ['hydro', 10, 5] },
  { seed: 12, days: 4, coal: 100, gas: 60, hydro: 60, wind: 100, sun: 80, store: 100, need: 145, goal: 960, dark: 2, fault: ['coal', 14, 5] },
];
/** Turns in a day: three hours each. */
export const SLOTS = 8;
export const STEP = 10;
export const PLANTS = ['coal', 'gas', 'hydro'] as const;
export type Plant = (typeof PLANTS)[number];
/** Change allowed each turn, and cost of ten units for one turn. */
export const HABIT: Record<Plant, { ramp: number; cost: number }> = { coal: { ramp: 20, cost: 1.5 }, gas: { ramp: 60, cost: 4 }, hydro: { ramp: 60, cost: 0 } };
export const PRICE = 3.2;
export const FINE = 9;
/** Power that can go in or out of the battery in one turn. */
export const RATE = 40;
export interface Report {
  need: number;
  made: number;
  wind: number;
  sun: number;
  /** Into the battery, or out of it when negative. */
  stored: number;
  short: number;
  earned: number;
}
export interface State {
  turn: number;
  out: Record<Plant, number>;
  /** What you have asked for next. */
  set: Record<Plant, number>;
  lake: number;
  store: number;
  money: number;
  dark: number;
  need: number[];
  wind: number[];
  sun: number[];
  log: Report[];
  lv: Level;
}
const DAY = [0.62, 0.6, 0.95, 1.08, 1.02, 1.1, 1.42, 0.98];
const LIGHT = [0, 0, 0.35, 0.85, 1, 0.65, 0.1, 0];
export const LAKE = 320;
export const turns = (lv: Level) => lv.days * SLOTS;
export function create(level: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 3571);
  const n = turns(lv);
  const ten = (v: number) => Math.round(v / 5) * 5;
  let gust = 0.3 + rng() * 0.5;
  let cloud = rng();
  const need: number[] = [];
  const wind: number[] = [];
  const sun: number[] = [];
  for (let t = 0; t < n; t++) {
    if (t % SLOTS === 0) cloud = 0.4 + rng() * 0.6;
    gust = Math.min(1, Math.max(0, gust + (rng() - 0.5) * 0.6));
    need.push(ten(lv.need * DAY[t % SLOTS]! * (0.92 + rng() * 0.16)));
    wind.push(ten(lv.wind * gust));
    sun.push(ten(lv.sun * LIGHT[t % SLOTS]! * cloud));
  }
  const out = { coal: Math.min(lv.coal, 40), gas: Math.min(lv.gas, 10), hydro: 0 };
  return { turn: 0, out, set: { ...out }, lake: lv.hydro ? LAKE * 0.5 : 0, store: lv.store / 2, money: 40, dark: 0, need, wind, sun, log: [], lv };
}
export const broken = (s: State, p: Plant, t = s.turn) => !!s.lv.fault && s.lv.fault[0] === p && t >= s.lv.fault[1] && t < s.lv.fault[1] + s.lv.fault[2];
/** Lowest and highest a plant can run this turn. */
export function range(s: State, p: Plant): [number, number] {
  if (broken(s, p)) return [0, 0];
  const { ramp } = HABIT[p];
  const top = p === 'hydro' ? Math.min(s.lv.hydro, Math.floor(s.lake / STEP) * STEP) : s.lv[p];
  return [Math.max(0, Math.min(top, s.out[p] - ramp)), Math.min(top, s.out[p] + ramp)];
}
export function ask(s: State, p: Plant, by: 1 | -1): boolean {
  const [lo, hi] = range(s, p);
  const v = s.set[p] + by * STEP;
  if (v < lo || v > hi) return false;
  s.set[p] = v;
  return true;
}
/** What would happen if you ran the next three hours as set. */
export function preview(s: State): Report {
  const t = s.turn;
  const made = PLANTS.reduce((a, p) => a + s.set[p], 0);
  const wind = s.wind[t]!;
  const sun = s.sun[t]!;
  const need = s.need[t]!;
  const spare = made + wind + sun - need;
  const stored = spare >= 0 ? Math.min(spare, RATE, s.lv.store - s.store) : -Math.min(-spare, RATE, s.store);
  const short = Math.max(0, -(spare - stored));
  const fuel = PLANTS.reduce((a, p) => a + (s.set[p] / 10) * HABIT[p].cost, 0);
  return { need, made, wind, sun, stored, short, earned: Math.round(((need - short) / 10) * PRICE - fuel - (short / 10) * FINE) };
}
export function run(s: State): Report {
  const r = preview(s);
  s.log.push(r);
  s.store = Math.max(0, Math.min(s.lv.store, s.store + r.stored * (r.stored > 0 ? 0.9 : 1)));
  // Rain fills the lake a little every turn.
  if (s.lv.hydro) s.lake = Math.min(LAKE, s.lake - s.set.hydro + s.lv.hydro * 0.45);
  s.money += r.earned;
  if (r.short > 0) s.dark++;
  s.out = { ...s.set };
  s.turn++;
  if (s.turn < turns(s.lv)) for (const p of PLANTS) {
    const [lo, hi] = range(s, p);
    s.set[p] = Math.min(hi, Math.max(lo, s.set[p]));
  }
  return r;
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (s.dark > s.lv.dark) return { won: false, stars: 0 };
  if (s.turn < turns(s.lv)) return null;
  return s.money >= s.lv.goal ? { won: true, stars: s.dark ? 1 : s.money >= s.lv.goal * 1.12 ? 3 : 2 } : { won: false, stars: 0 };
}
/** Settings for every turn that do well, found by trying changes. */
export function plan(level: number, effort = 3000, seed = 1): { sets: Record<Plant, number>[]; s: State } {
  const rng = createRng(seed);
  const n = turns(LEVELS[level]!);
  const go = (sets: Record<Plant, number>[]) => {
    const s = create(level);
    for (let t = 0; t < n; t++) {
      for (const p of PLANTS) {
        const [lo, hi] = range(s, p);
        s.set[p] = Math.min(hi, Math.max(lo, sets[t]![p]));
      }
      run(s);
    }
    return s;
  };
  const value = (s: State) => s.money - s.dark * 120 - s.log.reduce((a, r) => a + r.short, 0) * 2;
  const first = create(level);
  let best = Array.from({ length: n }, (_, t) => {
    const gap = first.need[t]! - first.wind[t]! - first.sun[t]!;
    const coal = Math.min(first.lv.coal, Math.max(0, Math.ceil(gap / 10) * 10));
    return { coal, gas: Math.max(0, Math.ceil((gap - coal) / 10) * 10), hydro: 0 };
  });
  let s = go(best);
  let v = value(s);
  for (let k = 0; k < effort; k++) {
    const b = best.map((x) => ({ ...x }));
    for (let m = 1 + Math.floor(rng() * 3); m > 0; m--) {
      const p = PLANTS[Math.floor(rng() * 3)]!;
      const t = Math.floor(rng() * n);
      const d = (Math.floor(rng() * 5) - 2) * STEP;
      for (let i = t; i < Math.min(n, t + 1 + Math.floor(rng() * 3)); i++) b[i]![p] = Math.max(0, Math.min(first.lv[p], b[i]![p] + d));
    }
    const t = go(b);
    if (value(t) >= v) {
      best = b;
      s = t;
      v = value(t);
    }
  }
  return { sets: best, s };
}
