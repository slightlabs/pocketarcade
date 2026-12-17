import { createRng } from '../shared/math';
import { REEFS } from './reefs';

/**
 * Reefkeeper: a small food web run day by day. Corals and seaweeds share the
 * sea bed; plankton drifts above. Grazers and hunters need food to breed and
 * shelter to hide in. Everything is measured as weight, so one number of
 * shark is worth a lot of shrimp. The same choices always give the same reef.
 */
export type Kind = 'coral' | 'weed' | 'drift' | 'grazer' | 'hunter';
export interface Species {
  id: string;
  kind: Kind;
  /** Shells to bring some in. */
  cost: number;
  /** What arrives each time, by weight (or cover, for things that grow in place). */
  batch: number;
  /** Weight of one animal, for counting them. */
  size: number;
  eats: string[];
  /** Growth, for things that grow in place. */
  grow?: number;
  /** How badly heat (0–1) and storms (0–1) hurt it. */
  heat?: number;
  storm?: number;
  color: string;
}
const s = (id: string, kind: Kind, cost: number, batch: number, size: number, eats: string, color: string, more: Partial<Species> = {}): Species => ({ id, kind, cost, batch, size, eats: eats ? eats.split(' ') : [], color, ...more });
export const SPECIES: Species[] = [
  s('staghorn', 'coral', 20, 6, 1, '', '#fb923c', { grow: 0.085, heat: 1, storm: 1 }),
  s('brain', 'coral', 26, 5, 1, '', '#a3e635', { grow: 0.05, heat: 0.35, storm: 0.2 }),
  s('table', 'coral', 24, 6, 1, '', '#c084fc', { grow: 0.07, heat: 0.8, storm: 0.8 }),
  s('fan', 'coral', 22, 5, 1, '', '#f472b6', { grow: 0.06, heat: 0.5, storm: 0.6 }),
  s('mushroom', 'coral', 24, 5, 1, '', '#f87171', { grow: 0.055, heat: 0.3, storm: 0.3 }),
  s('turf', 'weed', 8, 5, 1, '', '#65a30d', { grow: 0.3, heat: 0, storm: 0.3 }),
  s('kelp', 'weed', 12, 5, 1, '', '#4d7c0f', { grow: 0.24, heat: 0.4, storm: 0.7 }),
  s('seagrass', 'weed', 12, 5, 1, '', '#22c55e', { grow: 0.2, heat: 0.1, storm: 0.2 }),
  s('plankton', 'drift', 8, 12, 1, '', '#bae6fd', { grow: 0.42, heat: 0.3, storm: 0.1 }),
  s('krill', 'grazer', 12, 3, 0.1, 'plankton', '#fda4af'),
  s('snail', 'grazer', 10, 2, 0.2, 'turf', '#d6b48a'),
  s('urchin', 'grazer', 14, 3, 0.3, 'turf kelp', '#7c3aed'),
  s('clam', 'grazer', 16, 3, 0.6, 'plankton', '#67e8f9'),
  s('parrotfish', 'grazer', 22, 4, 0.8, 'turf kelp', '#2dd4bf'),
  s('tang', 'grazer', 20, 4, 0.5, 'turf seagrass', '#3b82f6'),
  s('clownfish', 'grazer', 18, 3, 0.3, 'plankton krill', '#f97316'),
  s('seahorse', 'grazer', 20, 2, 0.2, 'plankton krill', '#fde047'),
  s('turtle', 'grazer', 40, 6, 2.5, 'seagrass kelp', '#4ade80'),
  s('manta', 'grazer', 45, 7, 3, 'plankton krill', '#64748b'),
  s('butterfly', 'grazer', 20, 2, 0.3, 'staghorn table fan', '#facc15'),
  s('crab', 'hunter', 16, 2, 0.4, 'snail urchin', '#ef4444'),
  s('wrasse', 'hunter', 22, 2, 0.5, 'snail krill crab', '#818cf8'),
  s('lobster', 'hunter', 26, 2, 0.7, 'urchin snail clam', '#dc2626'),
  s('octopus', 'hunter', 32, 2, 1, 'crab lobster clam', '#e879f9'),
  s('triton', 'hunter', 30, 2, 0.6, 'starfish urchin', '#fcd34d'),
  s('grouper', 'hunter', 38, 3, 1.5, 'parrotfish tang clownfish wrasse butterfly', '#a16207'),
  s('moray', 'hunter', 36, 2, 1.2, 'crab wrasse tang octopus', '#84cc16'),
  s('barracuda', 'hunter', 42, 3, 1.6, 'parrotfish tang clownfish wrasse', '#94a3b8'),
  s('reefshark', 'hunter', 60, 5, 3, 'grouper barracuda moray tang parrotfish', '#6b7280'),
  s('hammerhead', 'hunter', 70, 7, 4, 'grouper barracuda reefshark octopus', '#475569'),
];
/** A pest: it is never bought, and does not count as a species to log. */
export const PEST = s('starfish', 'grazer', 0, 3, 0.5, 'staghorn table fan brain mushroom', '#be185d');
export const ALL = [...SPECIES, PEST];
const BY: Record<string, Species> = Object.fromEntries(ALL.map((x) => [x.id, x]));
export const get = (id: string) => BY[id]!;

export type EventKind = 'heat' | 'storm' | 'bloom' | 'pest' | 'nets';
export interface Happening {
  kind: EventKind;
  day: number;
  /** Days it lasts (heat and blooms). */
  len: number;
  power: number;
}
export type Goal =
  | { kind: 'coral'; n: number }
  | { kind: 'weed'; n: number }
  | { kind: 'species'; n: number }
  | { kind: 'health'; n: number }
  | { kind: 'alive'; id: string; n: number };
export const TOOLS = ['shade', 'wall', 'rake', 'dive'] as const;
export type Tool = (typeof TOOLS)[number];
export const TOOL_COST: Record<Tool, number> = { shade: 25, wall: 25, rake: 12, dive: 18 };
export interface Reef {
  days: number;
  shells: number;
  start: Record<string, number>;
  /** Species on offer. */
  shop: string[];
  events: Happening[];
  goals: Goal[];
}
export interface State {
  reef: Reef;
  day: number;
  shells: number;
  pop: Record<string, number>;
  /** Days each species has been doing well here. */
  settled: Record<string, number>;
  /** Days left of shade, and whether a breakwater stands. */
  shade: number;
  wall: boolean;
  history: { coral: number; weed: number; grazers: number; hunters: number; health: number }[];
  rng: () => number;
  done: 'won' | 'lost' | null;
}

const total = (p: Record<string, number>, kinds: Kind[]) => ALL.reduce((a, x) => a + (kinds.includes(x.kind) ? (p[x.id] ?? 0) : 0), 0);
export const coralOf = (st: State) => total(st.pop, ['coral']);
export const weedOf = (st: State) => total(st.pop, ['weed']);
/** Enough of a species to keep going: one animal, or 1% of the sea bed. */
export const alive = (st: State, id: string) => (st.pop[id] ?? 0) >= get(id).size;
export const countOf = (st: State, id: string) => {
  const x = get(id);
  const n = st.pop[id] ?? 0;
  return x.size === 1 && !x.eats.length ? Math.round(n) : Math.floor(n / x.size);
};
export const living = (st: State) => SPECIES.filter((x) => alive(st, x.id)).length;
/** 0–100: half for coral, and the rest for variety and for weed kept in check. */
export function health(st: State): number {
  const coral = Math.min(1, coralOf(st) / 55) * 50;
  const variety = Math.min(1, living(st) / 14) * 30;
  const weed = Math.max(0, 1 - Math.max(0, weedOf(st) - 15) / 45) * 20;
  return Math.round(coral + variety + weed);
}
export const income = (st: State) => 2 + Math.round(health(st) / 14);
/** Days a species must have lived here before a goal counts it, so last-minute shopping doesn't. */
export const SETTLE = 5;
export const settledCount = (st: State) => SPECIES.filter((x) => alive(st, x.id) && (st.settled[x.id] ?? 0) >= SETTLE).length;
export function goalValue(st: State, g: Goal): number {
  if (g.kind === 'coral') return Math.round(coralOf(st));
  if (g.kind === 'weed') return Math.round(weedOf(st));
  if (g.kind === 'species') return settledCount(st);
  if (g.kind === 'health') return health(st);
  return (st.settled[g.id] ?? 0) >= SETTLE ? countOf(st, g.id) : 0;
}
export const goalMet = (st: State, g: Goal) => (g.kind === 'weed' ? goalValue(st, g) <= g.n : goalValue(st, g) >= g.n);

export function newState(reef: Reef, seed = 1): State {
  const st: State = { reef, day: 0, shells: reef.shells, pop: { ...reef.start }, settled: {}, shade: 0, wall: false, history: [], rng: createRng(seed), done: null };
  note(st);
  return st;
}
function note(st: State): void {
  st.history.push({ coral: coralOf(st), weed: weedOf(st), grazers: total(st.pop, ['grazer']), hunters: total(st.pop, ['hunter']), health: health(st) });
}
export const heatNow = (st: State) => {
  const h = st.reef.events.filter((e) => e.kind === 'heat' && st.day >= e.day && st.day < e.day + e.len).reduce((a, e) => Math.max(a, e.power), 0);
  return st.shade > 0 ? h * 0.35 : h;
};

const EAT = { grazer: 0.42, hunter: 0.2 };
const KEEP = { grazer: 0.065, hunter: 0.028 };
const GAIN = 0.36;

/** Live one day. Returns the events that began. */
export function nextDay(st: State): EventKind[] {
  if (st.done) return [];
  st.day++;
  const p = st.pop;
  const began: EventKind[] = [];
  const heat = heatNow(st);
  if (st.shade > 0) st.shade--;
  const bloom = st.reef.events.some((e) => e.kind === 'bloom' && st.day >= e.day && st.day < e.day + e.len);
  for (const e of st.reef.events) {
    if (e.day !== st.day) continue;
    began.push(e.kind);
    if (e.kind === 'storm') {
      const hit = st.wall ? e.power * 0.35 : e.power;
      st.wall = false;
      for (const x of ALL) if (p[x.id] && x.storm) p[x.id]! *= 1 - hit * x.storm * 0.6;
    }
    if (e.kind === 'pest') p[PEST.id] = (p[PEST.id] ?? 0) + e.power * 5;
    if (e.kind === 'nets') for (const x of ALL) if (p[x.id] && x.size >= 0.5 && (x.kind === 'hunter' || x.kind === 'grazer') && x.id !== PEST.id) p[x.id]! *= 1 - e.power * 0.5;
  }
  const coral = coralOf(st);
  const weed = weedOf(st);
  const free = Math.max(0, 100 - coral - weed) / 100;
  const next: Record<string, number> = {};
  // Things that grow in place.
  for (const x of ALL) {
    const n = p[x.id] ?? 0;
    if (!n || x.eats.length) continue;
    let g = x.grow! * n;
    if (x.kind === 'drift') g *= 1 - n / 60;
    else g *= free;
    if (x.kind === 'coral') g -= n * 0.035 * Math.max(0, Math.min(1, (weed - 25) / 40)); // smothered
    if (bloom && x.kind !== 'coral') g *= 1.9;
    g -= n * heat * (x.heat ?? 0) * 0.11;
    next[x.id] = n + g;
  }
  // Who eats what. A hungry look for rare food is wasted, so the last few always hide.
  const shelter = 0.35 + Math.min(1, coral / 50) * 0.65;
  for (const x of ALL) {
    const n = p[x.id] ?? 0;
    if (!n || !x.eats.length) continue;
    const kind = x.kind as 'grazer' | 'hunter';
    const plants = !get(x.eats[0]!).eats.length;
    const avail = x.eats.map((id) => {
      const m = p[id] ?? 0;
      const half = plants ? 9 : 2.5;
      return (m * m) / (m + half);
    });
    const food = avail.reduce((a, b) => a + b, 0);
    const full = food / (food + (plants ? 6 : 2.5));
    const eaten = EAT[kind] * n * full;
    if (food > 0) x.eats.forEach((id, i) => {
      const share = (eaten * avail[i]!) / food;
      next[id] = (next[id] ?? p[id] ?? 0) - Math.min(share, (p[id] ?? 0) * 0.3);
    });
    const crowd = n / ((kind === 'hunter' ? 12 : 16) * shelter);
    next[x.id] = (next[x.id] ?? n) + eaten * GAIN * Math.max(0, 1 - crowd) - n * KEEP[kind] * (1 + heat * 0.4);
  }
  for (const x of ALL) {
    const n = next[x.id] ?? 0;
    const least = x.eats.length ? x.size * 0.6 : 0.4;
    if (n < least) delete p[x.id];
    else p[x.id] = Math.min(n, 100);
  }
  // Weed drifts in on the current, so bare rock never stays bare.
  if (weedOf(st) < 1) p.turf = (p.turf ?? 0) + 0.5;
  for (const x of SPECIES) st.settled[x.id] = alive(st, x.id) ? (st.settled[x.id] ?? 0) + 1 : 0;
  st.shells += income(st);
  note(st);
  if (coralOf(st) < 1.5 && st.reef.goals.length) st.done = 'lost';
  else if (st.day >= st.reef.days) st.done = st.reef.goals.every((g) => goalMet(st, g)) ? 'won' : 'lost';
  return began;
}
export const LOG_DAYS = 8;
/** Species settled long enough to write in the log. */
export const settledNow = (st: State) => SPECIES.filter((x) => (st.settled[x.id] ?? 0) >= LOG_DAYS).map((x) => x.id);

export function canBuy(st: State, id: string): boolean {
  const x = get(id);
  if (st.done || st.shells < x.cost) return false;
  return x.kind !== 'coral' && x.kind !== 'weed' ? true : coralOf(st) + weedOf(st) + x.batch <= 100;
}
export function buy(st: State, id: string): boolean {
  if (!st.reef.shop.includes(id) || !canBuy(st, id)) return false;
  st.shells -= get(id).cost;
  st.pop[id] = (st.pop[id] ?? 0) + get(id).batch;
  return true;
}
export const canUse = (st: State, t: Tool) =>
  !st.done && st.shells >= TOOL_COST[t] && (t === 'shade' ? st.shade === 0 : t === 'wall' ? !st.wall : t === 'rake' ? weedOf(st) >= 4 : alive(st, PEST.id));
export function applyTool(st: State, t: Tool): boolean {
  if (!canUse(st, t)) return false;
  st.shells -= TOOL_COST[t];
  if (t === 'shade') st.shade = 7;
  else if (t === 'wall') st.wall = true;
  else if (t === 'rake') {
    for (const x of SPECIES) if (x.kind === 'weed' && st.pop[x.id]) st.pop[x.id]! *= 0.5;
  } else st.pop[PEST.id] = st.pop[PEST.id]! * 0.3;
  return true;
}
export const starsFor = (h: number) => (h >= 75 ? 3 : h >= 60 ? 2 : 1);

export const eatenBy = (id: string) => ALL.filter((x) => x.eats.includes(id)).map((x) => x.id);

export interface Progress {
  stars: number[];
  current: number;
  log: string[];
}
export const newProgress = (): Progress => ({ stars: Array.from({ length: REEFS.length }, () => 0), current: 0, log: [] });
export const unlocked = (p: Progress, i: number) => i === 0 || p.stars[i]! > 0 || p.stars[i - 1]! > 0;
/** Reefs come in seasons of four; finishing one ends the run. */
export const PER_SEASON = 4;
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
