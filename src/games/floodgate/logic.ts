import { createRng } from '../shared/math';

/** A river of dams and towns in a wet season: let water through early, but keep enough for summer. */
export interface Place {
  kind: 'dam' | 'town';
  x: number;
  y: number;
  /** The place downstream, or -1 for the sea. */
  to: number;
  /** Dams: most water held. Towns: most flow that stays inside the banks. */
  size: number;
  /** How much of each rainfall lands here. */
  share: number;
  start: number;
}
const dam = (x: number, y: number, to: number, size: number, share: number, start = 0.5): Place => ({ kind: 'dam', x, y, to, size, share, start: Math.round(size * start) });
const town = (x: number, y: number, to: number, size: number, share = 0): Place => ({ kind: 'town', x, y, to, size, share, start: 0 });
/** Rivers, listed from the hills to the sea. */
const RIVERS: Place[][] = [
  [dam(180, 120, 1, 60, 1), town(180, 270, -1, 14)],
  [dam(180, 95, 1, 45, 0.7), dam(180, 205, 2, 50, 0.5), town(180, 320, -1, 14)],
  [dam(95, 120, 2, 50, 0.6), dam(265, 120, 2, 40, 0.7), town(180, 280, -1, 16, 0.1)],
  [dam(95, 95, 2, 40, 0.6), dam(265, 95, 2, 40, 0.6), dam(180, 205, 3, 45, 0.3), town(180, 320, -1, 16, 0.1)],
  [dam(95, 95, 1, 45, 0.8), town(95, 190, 3, 13, 0.1), dam(265, 120, 3, 40, 0.6), dam(180, 280, 4, 45, 0.2), town(180, 365, -1, 18)],
  [dam(95, 90, 2, 40, 0.6), dam(265, 90, 3, 40, 0.6), town(95, 190, 4, 12, 0.1), town(265, 190, 4, 12, 0.1), dam(180, 270, 5, 55, 0.2), town(180, 365, -1, 20)],
];
export interface Level {
  river: number;
  seed: number;
  turns: number;
  /** Average rain, and how uneven it is. */
  rain: number;
  wild: number;
  /** Flood damage allowed, and water to have left in the dams at the end. */
  harm: number;
  keep: number;
  /** Days of forecast that can be trusted. */
  sight: number;
}
export const LEVELS: Level[] = [
  { river: 0, seed: 6, turns: 8, rain: 10, wild: 0.6, harm: 6, keep: 25, sight: 4 },
  { river: 0, seed: 1, turns: 10, rain: 11, wild: 1, harm: 6, keep: 30, sight: 4 },
  { river: 1, seed: 17, turns: 10, rain: 8.5, wild: 0.9, harm: 8, keep: 45, sight: 4 },
  { river: 2, seed: 22, turns: 10, rain: 8.5, wild: 0.9, harm: 8, keep: 45, sight: 4 },
  { river: 1, seed: 5, turns: 12, rain: 9, wild: 1.2, harm: 8, keep: 50, sight: 3 },
  { river: 2, seed: 2, turns: 12, rain: 9, wild: 1.2, harm: 8, keep: 50, sight: 3 },
  { river: 3, seed: 4, turns: 12, rain: 7.5, wild: 1.1, harm: 8, keep: 65, sight: 3 },
  { river: 4, seed: 3, turns: 12, rain: 8, wild: 1, harm: 10, keep: 70, sight: 3 },
  { river: 3, seed: 5, turns: 14, rain: 8, wild: 1.3, harm: 10, keep: 70, sight: 3 },
  { river: 5, seed: 1, turns: 13, rain: 8, wild: 1.1, harm: 10, keep: 75, sight: 3 },
  { river: 4, seed: 4, turns: 14, rain: 8.5, wild: 1.3, harm: 12, keep: 75, sight: 2 },
  { river: 5, seed: 6, turns: 15, rain: 8.5, wild: 1.4, harm: 12, keep: 85, sight: 2 },
];
export const GATES = 4;
/** Water let through for each notch a gate is open. */
export const NOTCH = 4;
export interface State {
  places: Place[];
  /** Water in each dam, or the last flow through each town. */
  water: number[];
  gate: number[];
  /** Water on its way to each place, arriving tomorrow. */
  coming: number[];
  rain: number[];
  day: number;
  harm: number;
  /** What happened yesterday: places that flooded or overflowed. */
  news: { at: number; n: number; spill: boolean }[];
  lv: Level;
}
export function create(level: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 104729);
  const places = RIVERS[lv.river]!;
  // Wet spells come in humps: dry days, then a storm.
  const rain = Array.from({ length: lv.turns }, () => Math.max(0, Math.round(lv.rain * (1 + (rng() - 0.5) * 0.4))));
  for (let k = 0; k < Math.ceil(lv.turns / 5); k++) {
    const at = 2 + Math.floor(rng() * (lv.turns - 3));
    rain[at] = Math.round(rain[at]! + lv.rain * lv.wild * 1.2);
    if (at + 1 < lv.turns) rain[at + 1] = Math.round(rain[at + 1]! + lv.rain * lv.wild * 0.6);
    const dry = Math.floor(rng() * lv.turns);
    rain[dry] = Math.round(rain[dry]! * (1 - Math.min(0.8, lv.wild * 0.6)));
  }
  return { places, water: places.map((p) => p.start), gate: places.map((p) => (p.kind === 'dam' ? 1 : 0)), coming: places.map(() => 0), rain, day: 0, harm: 0, news: [], lv };
}
export const stored = (s: State) => Math.round(s.places.reduce((a, p, i) => a + (p.kind === 'dam' ? s.water[i]! : 0), 0));
export const released = (s: State, i: number) => Math.min(s.water[i]!, s.gate[i]! * NOTCH);
/** Flow a town will see tomorrow if the gates stay as they are. */
export function expected(s: State, i: number): number {
  return s.places.reduce((a, p, j) => a + (p.to === i ? (p.kind === 'dam' ? released(s, j) : s.coming[j]!) : 0), 0) * 1 + (s.rain[s.day] ?? 0) * s.places[i]!.share;
}
export function setGate(s: State, i: number, by: 1 | -1): boolean {
  const n = s.gate[i]! + by;
  if (s.places[i]!.kind !== 'dam' || n < 0 || n > GATES) return false;
  s.gate[i] = n;
  return true;
}
/** One day: rain falls, gates run, and water moves one place downstream. */
export function nextDay(s: State): void {
  if (s.day >= s.lv.turns) return;
  const rain = s.rain[s.day]!;
  s.news = [];
  const next = s.places.map(() => 0);
  s.places.forEach((p, i) => {
    let out: number;
    if (p.kind === 'dam') {
      out = released(s, i);
      s.water[i] = s.water[i]! - out + s.coming[i]! + rain * p.share;
      const over = s.water[i]! - p.size;
      if (over > 0.01) {
        // Water over the top can't be held back, and it damages the dam.
        s.water[i] = p.size;
        out += over;
        s.harm += over * 0.5;
        s.news.push({ at: i, n: Math.round(over), spill: true });
      }
    } else {
      out = s.coming[i]! + rain * p.share;
      s.water[i] = out;
      const over = out - p.size;
      if (over > 0.01) {
        s.harm += over;
        s.news.push({ at: i, n: Math.ceil(over), spill: false });
      }
    }
    if (p.to >= 0) next[p.to]! += out;
  });
  s.coming = next;
  s.day++;
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (s.harm > s.lv.harm) return { won: false, stars: 0 };
  if (s.day < s.lv.turns) return null;
  if (stored(s) < s.lv.keep) return { won: false, stars: 0 };
  return { won: true, stars: s.harm < 0.5 ? 3 : s.harm <= s.lv.harm / 2 ? 2 : 1 };
}
/** Gate settings for every day that bring the season home safely, or the best found. */
export function plan(level: number, effort = 4000, seed = 1): { gates: number[][]; stars: number } {
  const first = create(level);
  const dams = first.places.flatMap((p, i) => (p.kind === 'dam' ? [i] : []));
  const rng = createRng(seed);
  const run = (g: number[][]) => {
    const s = create(level);
    for (const day of g) {
      dams.forEach((i, k) => (s.gate[i] = day[k]!));
      nextDay(s);
    }
    const short = Math.max(0, s.lv.keep - stored(s));
    return { bad: s.harm + short, s };
  };
  let best = Array.from({ length: first.lv.turns }, () => dams.map(() => 2));
  let now = run(best);
  for (let k = 0; k < effort && now.bad > 0.01; k++) {
    const g = best.map((d) => [...d]);
    for (let m = 1 + Math.floor(rng() * 3); m > 0; m--) g[Math.floor(rng() * g.length)]![Math.floor(rng() * dams.length)] = Math.floor(rng() * (GATES + 1));
    const r = run(g);
    if (r.bad <= now.bad) {
      best = g;
      now = r;
    }
  }
  return { gates: best, stars: result(now.s)?.stars ?? 0 };
}
