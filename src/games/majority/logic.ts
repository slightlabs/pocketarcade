import { createRng } from '../shared/math';

/** A campaign for seats: move the voters that matter in the places that are close. */
export interface Level {
  seed: number;
  places: number;
  weeks: number;
  /** Funds each week for you and for the other side. */
  funds: number;
  foe: number;
  /** Average lead you start with; below zero means behind. */
  start: number;
  /** How carelessly the rival spends. */
  slip: number;
}
export const LEVELS: Level[] = [
  { seed: 1, places: 7, weeks: 5, funds: 12, foe: 8, start: -3, slip: 0.6 },
  { seed: 2, places: 8, weeks: 5, funds: 12, foe: 9, start: -3, slip: 0.5 },
  { seed: 3, places: 9, weeks: 6, funds: 12, foe: 9, start: -2, slip: 0.4 },
  { seed: 4, places: 10, weeks: 6, funds: 12, foe: 9, start: -2, slip: 0.35 },
  { seed: 5, places: 10, weeks: 6, funds: 12, foe: 10, start: -1, slip: 0.3 },
  { seed: 6, places: 11, weeks: 6, funds: 10, foe: 9, start: 0, slip: 0.25 },
  { seed: 7, places: 11, weeks: 7, funds: 12, foe: 11, start: 1, slip: 0.2 },
  { seed: 8, places: 12, weeks: 7, funds: 12, foe: 11, start: 0, slip: 0.2 },
  { seed: 9, places: 12, weeks: 5, funds: 14, foe: 13, start: -2, slip: 0.15 },
  { seed: 10, places: 12, weeks: 8, funds: 12, foe: 11, start: 2, slip: 0.1 },
  { seed: 11, places: 12, weeks: 7, funds: 12, foe: 12, start: 4, slip: 0.1 },
  { seed: 12, places: 12, weeks: 8, funds: 12, foe: 12, start: 6, slip: 0.1 },
];
export const GROUPS = 4;
/** Each group dislikes it a little when the next-but-one is courted. */
export const AGAINST = [2, 3, 0, 1];
export interface Place {
  seats: number;
  /** Share of each group; adds up to 1. */
  mix: number[];
  /** Your lead from local habit and visits; above zero favours you. */
  local: number;
}
export type Act = { kind: 'rally' | 'doors'; at: number } | { kind: 'ad'; at: number };
export const COST = { rally: 5, doors: 3, ad: 4 };
export const PUSH = { rally: 9, doors: 4, ad: 6 };
export interface State {
  places: Place[];
  /** Your standing with each group across the country. */
  mood: number[];
  /** Ads already run to each group this week, by you and by the rival: each repeat does less. */
  ads: [number[], number[]];
  /** Rallies held this week, which fade; doors last. */
  heat: number[];
  week: number;
  money: number;
  foeMoney: number;
  /** What the rival did last week. */
  news: Act[];
  over: boolean;
  lv: Level;
  rng: () => number;
}
export function create(level: number, seed = 1): State {
  const lv = LEVELS[level]!;
  const map = createRng(lv.seed * 4099);
  const places = Array.from({ length: lv.places }, (): Place => {
    const raw = Array.from({ length: GROUPS }, () => 0.15 + map() * map() * 2);
    const sum = raw.reduce((a, b) => a + b, 0);
    return { seats: 2 + Math.floor(map() * map() * 9), mix: raw.map((v) => v / sum), local: lv.start + (map() - 0.5) * 24 };
  });
  // An odd number of seats, so someone always wins.
  if (places.reduce((a, p) => a + p.seats, 0) % 2 === 0) places[0]!.seats++;
  return { places, mood: Array<number>(GROUPS).fill(0), ads: [Array<number>(GROUPS).fill(0), Array<number>(GROUPS).fill(0)], heat: places.map(() => 0), week: 1, money: lv.funds, foeMoney: lv.foe, news: [], over: false, lv, rng: createRng(seed * 31 + level) };
}
export const lead = (s: State, i: number) => {
  const p = s.places[i]!;
  return p.local + s.heat[i]! + p.mix.reduce((a, m, g) => a + m * s.mood[g]!, 0);
};
export const allSeats = (s: State) => s.places.reduce((a, p) => a + p.seats, 0);
export const seats = (s: State) => s.places.reduce((a, p, i) => a + (lead(s, i) > 0 ? p.seats : 0), 0);
export const need = (s: State) => Math.floor(allSeats(s) / 2) + 1;
function apply(s: State, a: Act, side: 1 | -1): void {
  if (a.kind === 'ad') {
    const ran = s.ads[side > 0 ? 0 : 1];
    const push = PUSH.ad * 0.6 ** ran[a.at]!;
    ran[a.at]!++;
    s.mood[a.at]! += side * push;
    s.mood[AGAINST[a.at]!]! -= side * push * 0.35;
  } else if (a.kind === 'rally') s.heat[a.at]! += side * PUSH.rally;
  else s.places[a.at]!.local += side * PUSH.doors;
}
export function act(s: State, a: Act): boolean {
  if (s.over || s.money < COST[a.kind]) return false;
  s.money -= COST[a.kind];
  apply(s, a, 1);
  return true;
}
/** Expected seats, counting close places as nearly even. */
function hope(s: State): number {
  const spread = 2.5 + (s.lv.weeks - s.week) * 1.1;
  return s.places.reduce((a, p, i) => a + p.seats / (1 + Math.exp(-lead(s, i) / spread)), 0);
}
/** The best use of money for one side, or null if none is affordable. */
export function advise(s: State, side: 1 | -1, money: number): Act | null {
  const all: Act[] = [...s.places.flatMap((_, at): Act[] => [{ kind: 'rally', at }, { kind: 'doors', at }]), ...Array.from({ length: GROUPS }, (_, at): Act => ({ kind: 'ad', at }))];
  const now = hope(s);
  let best: Act | null = null;
  let top = -Infinity;
  for (const a of all) {
    if (COST[a.kind] > money) continue;
    const t: State = { ...s, places: s.places.map((p) => ({ ...p })), mood: [...s.mood], heat: [...s.heat], ads: [[...s.ads[0]], [...s.ads[1]]] };
    apply(t, a, side);
    // A rally has faded by next week, so it is worth less early on.
    const v = ((hope(t) - now) * side * (a.kind === 'rally' && s.week < s.lv.weeks ? 0.55 : 1)) / COST[a.kind];
    if (v > top) {
      top = v;
      best = a;
    }
  }
  return best;
}
export function endWeek(s: State): void {
  if (s.over) return;
  s.news = [];
  while (s.foeMoney >= COST.doors) {
    let a = advise(s, -1, s.foeMoney)!;
    if (s.rng() < s.lv.slip) a = { kind: 'doors', at: Math.floor(s.rng() * s.places.length) };
    s.foeMoney -= COST[a.kind];
    apply(s, a, -1);
    s.news.push(a);
  }
  if (s.week >= s.lv.weeks) {
    s.over = true;
    return;
  }
  s.week++;
  // Money can be saved up, but only so much.
  s.money = Math.min(s.lv.funds * 2, s.money + s.lv.funds);
  s.foeMoney += s.lv.foe;
  s.heat = s.heat.map((h) => h * 0.5);
  s.ads.forEach((a) => a.fill(0));
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (!s.over) return null;
  const share = seats(s) / allSeats(s);
  return { won: seats(s) >= need(s), stars: share >= 0.68 ? 3 : share >= 0.58 ? 2 : 1 };
}
