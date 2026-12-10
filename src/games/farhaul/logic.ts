/**
 * Farhaul: a space trading career. Ten systems, eight goods. Buy where a good is made, sell where it is wanted,
 * ride the news, upgrade the ship and take contracts — then retire after 120 days on your net worth.
 */
import type { Difficulty } from '../shared/difficulty';

export const DAYS = 120;
export const MAP_W = 340;
export const MAP_H = 400;
export const N_SYS = 10;
export const GOODS = 8;
// Grain, Water, Ore, Alloys, Medicine, Electronics, Luxuries, Relics
export const BASE = [30, 22, 60, 140, 210, 320, 520, 900];
export type Econ = 0 | 1 | 2 | 3 | 4 | 5; // agri, ice, mining, industry, tech, capital
/** Price factor by economy for each good: < 1 where it is made, > 1 where it is wanted. */
export const ECON_MOD: number[][] = [
  [0.55, 1.1, 1.3, 1.25, 1.15, 1.2, 1.1, 1.1], // agri
  [1.3, 0.5, 1.1, 1.2, 1.2, 1.15, 1.2, 1.0], // ice world
  [1.35, 1.25, 0.55, 0.95, 1.25, 1.2, 1.15, 0.9], // mining
  [1.2, 1.15, 1.35, 0.65, 1.05, 0.95, 1.1, 1.15], // industry
  [1.15, 1.2, 1.15, 1.3, 0.7, 0.6, 1.05, 1.2], // tech
  [1.25, 1.3, 1.2, 1.2, 1.25, 1.2, 0.85, 1.45], // capital
];

export interface Sys {
  x: number;
  y: number;
  econ: Econ;
  hue: number;
  ring: boolean;
  danger: number; // 0..1 pirate risk on jumps into it
  yard: boolean; // sells upgrades
}
export interface News {
  sys: number;
  good: number;
  mult: number;
  until: number;
}
export interface Contract {
  good: number;
  qty: number;
  to: number;
  due: number;
  pay: number;
}
export interface Ship {
  cargo: number; // capacity
  fuelMax: number;
  engine: number; // 1..4
  guns: number; // 0..4
  shield: number; // 0..4
  hull: number; // 0..100
}
export type Up = 'cargo' | 'fuelMax' | 'engine' | 'guns' | 'shield';
export const UP_MAX: Record<Up, number> = { cargo: 100, fuelMax: 24, engine: 4, guns: 4, shield: 4 };
export const UP_STEP: Record<Up, number> = { cargo: 20, fuelMax: 4, engine: 1, guns: 1, shield: 1 };
export const upCost = (k: Up, cur: number) => {
  const lvl = k === 'cargo' ? (cur - 20) / 20 : k === 'fuelMax' ? (cur - 12) / 4 : k === 'engine' ? cur - 1 : cur;
  return Math.round({ cargo: 1500, fuelMax: 900, engine: 2500, guns: 1800, shield: 1600 }[k] * 1.9 ** lvl);
};

export interface Encounter {
  kind: 'pirate' | 'salvage' | 'patrol';
  demand: number; // pirates' toll or patrol fine
  good: number; // salvage good
  qty: number;
}
export interface State {
  seed: number;
  diff: Difficulty;
  systems: Sys[];
  drift: number[][]; // [sys][good] multiplier
  impact: number[][]; // [sys][good] our own trading's push on the price
  news: News[];
  day: number;
  at: number;
  credits: number;
  hold: number[];
  paid: number[]; // total paid per good (for average cost)
  fuel: number;
  ship: Ship;
  contracts: Contract[]; // accepted
  offers: Contract[]; // on the board at the current system
  enc: Encounter | null;
  dest: number; // where we were heading when an encounter struck
  log: string[];
  done: boolean;
  peak: number;
  invested: number;
  seen: (number[] | null)[]; // last prices seen at each system
  seenDay: number[];
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const R = (st: State) => {
  const s = { seed: st.seed };
  const v = rand(s);
  st.seed = s.seed;
  return v;
};

export const DIFF = {
  easy: { credits: 2500, pirate: 0.7, spread: 1.1 },
  normal: { credits: 1500, pirate: 1, spread: 1 },
  hard: { credits: 1000, pirate: 1.3, spread: 0.92 },
};

export function makeSystems(seed: number): Sys[] {
  const s = { seed: seed ^ 0xa11ce };
  const out: Sys[] = [];
  const econs: Econ[] = [5, 0, 0, 1, 2, 2, 3, 3, 4, 4];
  for (let i = econs.length - 1; i > 0; i--) {
    const j = 1 + Math.floor(rand(s) * i);
    if (i === 0) break;
    [econs[i], econs[j]] = [econs[j]!, econs[i]!];
  }
  for (let i = 0; i < N_SYS; i++) {
    for (let tries = 0; tries < 200; tries++) {
      const x = 30 + rand(s) * (MAP_W - 60);
      const y = 30 + rand(s) * (MAP_H - 60);
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 70)) continue;
      const e = econs[i]!;
      out.push({ x, y, econ: e, hue: [100, 190, 25, 0, 270, 45][e]! + Math.floor(rand(s) * 30), ring: rand(s) < 0.35, danger: e === 5 ? 0.05 : e === 2 ? 0.35 : 0.15 + rand(s) * 0.2, yard: e === 5 || e === 3 || e === 4 });
      break;
    }
  }
  return out;
}

export const dist = (st: State, a: number, b: number) => Math.hypot(st.systems[a]!.x - st.systems[b]!.x, st.systems[a]!.y - st.systems[b]!.y);
export const fuelFor = (st: State, a: number, b: number) => Math.max(1, Math.ceil(dist(st, a, b) / 40));
export const daysFor = (st: State, a: number, b: number) => Math.max(1, Math.ceil(dist(st, a, b) / (28 + st.ship.engine * 12)));
export const FUEL_PRICE = 18;

export function price(st: State, sys: number, good: number): number {
  const sp = DIFF[st.diff].spread;
  const mod = ECON_MOD[st.systems[sys]!.econ]![good]!;
  const m = 1 + (mod - 1) * sp;
  let p = BASE[good]! * m * st.drift[sys]![good]! * st.impact[sys]![good]!;
  for (const n of st.news) if (n.sys === sys && n.good === good && n.until >= st.day) p *= n.mult;
  return Math.max(1, Math.round(p));
}
/** Selling fetches a little less than the buying price. */
export const sellPrice = (st: State, sys: number, good: number) => Math.round(price(st, sys, good) * 0.94);

export const used = (st: State) => st.hold.reduce((a, b) => a + b, 0);
export const netWorth = (st: State) => {
  let w = st.credits + Math.round(st.invested * 0.5);
  for (let g = 0; g < GOODS; g++) w += st.hold[g]! * Math.round(BASE[g]! * 0.8);
  return w;
};

export function create(seed: number, diff: Difficulty): State {
  const systems = makeSystems(seed);
  const st: State = {
    seed,
    diff,
    systems,
    drift: systems.map(() => Array(GOODS).fill(1)),
    impact: systems.map(() => Array(GOODS).fill(1)),
    news: [],
    day: 1,
    at: systems.findIndex((s) => s.econ === 5),
    credits: DIFF[diff].credits,
    hold: Array(GOODS).fill(0),
    paid: Array(GOODS).fill(0),
    fuel: 12,
    ship: { cargo: 20, fuelMax: 12, engine: 1, guns: 0, shield: 0, hull: 100 },
    contracts: [],
    offers: [],
    enc: null,
    dest: -1,
    log: [],
    done: false,
    peak: 0,
    invested: 0,
    seen: systems.map(() => null),
    seenDay: systems.map(() => 0),
  };
  for (let k = 0; k < 6; k++) tick(st);
  st.day = 1;
  st.offers = makeOffers(st);
  look(st);
  st.peak = netWorth(st);
  return st;
}

/** One day passes: prices drift, news comes and goes. */
export function tick(st: State) {
  for (const row of st.drift)
    for (let g = 0; g < GOODS; g++) {
      const v = row[g]! * (1 + (R(st) - 0.5) * 0.12);
      row[g] = Math.max(0.7, Math.min(1.35, v + (1 - v) * 0.08));
    }
  for (const row of st.impact) for (let g = 0; g < GOODS; g++) row[g] = 1 + (row[g]! - 1) * 0.8;
  st.news = st.news.filter((n) => n.until >= st.day);
  if (R(st) < 0.22) {
    const shortage = R(st) < 0.55;
    st.news.push({ sys: Math.floor(R(st) * N_SYS), good: Math.floor(R(st) * GOODS), mult: shortage ? 1.6 + R(st) * 0.6 : 0.45 + R(st) * 0.15, until: st.day + 6 + Math.floor(R(st) * 8) });
  }
  st.day++;
}

/** Each unit traded moves this market's price by this fraction (it relaxes back over a few days). */
export const DEPTH = 0.007;

/** Cost of buying n more units here (the price climbs as you buy). */
export function buyCost(st: State, good: number, n: number) {
  return Math.round(price(st, st.at, good) * n * (1 + (DEPTH * (n - 1)) / 2));
}
export function sellValue(st: State, good: number, n: number) {
  return Math.round(sellPrice(st, st.at, good) * n * Math.max(0.3, 1 - (DEPTH * (n - 1)) / 2));
}

export function buy(st: State, good: number, qty: number): number {
  let n = Math.max(0, Math.min(qty, st.ship.cargo - used(st)));
  while (n > 0 && buyCost(st, good, n) > st.credits) n--;
  if (!n) return 0;
  const cost = buyCost(st, good, n);
  st.credits -= cost;
  st.hold[good]! += n;
  st.paid[good]! += cost;
  st.impact[st.at]![good] = Math.min(2.5, st.impact[st.at]![good]! * (1 + DEPTH * n));
  return n;
}
export function sell(st: State, good: number, qty: number): number {
  // Goods promised to a contract here are delivered first, not sold.
  const n = Math.max(0, Math.min(qty, st.hold[good]!));
  if (!n) return 0;
  const value = sellValue(st, good, n);
  const avg = st.paid[good]! / st.hold[good]!;
  st.paid[good]! -= avg * n;
  st.hold[good]! -= n;
  st.credits += value;
  st.impact[st.at]![good] = Math.max(0.4, st.impact[st.at]![good]! * (1 - DEPTH * n));
  return n;
}
export const avgCost = (st: State, good: number) => (st.hold[good]! ? Math.round(st.paid[good]! / st.hold[good]!) : 0);

export function refuel(st: State): number {
  const need = st.ship.fuelMax - st.fuel;
  const n = Math.min(need, Math.floor(st.credits / FUEL_PRICE));
  st.fuel += n;
  st.credits -= n * FUEL_PRICE;
  return n;
}
export function repairCost(st: State) {
  return (100 - st.ship.hull) * 25;
}
export function repair(st: State): boolean {
  const c = repairCost(st);
  if (!c || st.credits < c) return false;
  st.credits -= c;
  st.ship.hull = 100;
  return true;
}

export function upgrade(st: State, k: Up): boolean {
  if (!st.systems[st.at]!.yard) return false;
  const cur = st.ship[k];
  if (cur >= UP_MAX[k]) return false;
  const c = upCost(k, cur);
  if (st.credits < c) return false;
  st.credits -= c;
  st.invested += c;
  st.ship[k] = cur + UP_STEP[k];
  if (k === 'fuelMax') st.fuel += UP_STEP[k];
  return true;
}

export function makeOffers(st: State): Contract[] {
  const out: Contract[] = [];
  const n = 2 + Math.floor(R(st) * 2);
  for (let i = 0; i < n; i++) {
    let to = Math.floor(R(st) * N_SYS);
    if (to === st.at) to = (to + 1) % N_SYS;
    const good = Math.floor(R(st) * 6);
    const qty = 5 + Math.floor(R(st) * 4) * 5;
    const days = daysFor(st, st.at, to);
    const value = BASE[good]! * qty;
    out.push({ good, qty, to, due: st.day + days * 2 + 4 + Math.floor(R(st) * 6), pay: Math.round(value * (0.45 + R(st) * 0.3) + 120 * days) });
  }
  return out;
}

export function accept(st: State, i: number): boolean {
  const c = st.offers[i];
  if (!c || st.contracts.length >= 3) return false;
  st.contracts.push(c);
  st.offers.splice(i, 1);
  return true;
}

export type ArriveEv = { t: 'deliver'; pay: number; good: number; qty: number } | { t: 'late'; good: number };

/** Remember this port's prices (shown on the map later). */
export function look(st: State) {
  st.seen[st.at] = Array.from({ length: GOODS }, (_, g) => price(st, st.at, g));
  st.seenDay[st.at] = st.day;
}

/** Out of fuel and money: a tug takes you to the nearest system, which costs days. */
export function nearest(st: State) {
  let n = -1;
  for (let i = 0; i < N_SYS; i++) if (i !== st.at && (n < 0 || dist(st, st.at, i) < dist(st, st.at, n))) n = i;
  return n;
}
export const stranded = (st: State) => st.fuel + Math.floor(st.credits / FUEL_PRICE) < fuelFor(st, st.at, nearest(st));
export function tow(st: State): ArriveEv[] {
  const to = nearest(st);
  for (let k = 0; k < 4; k++) tick(st);
  st.fuel = 0;
  return arrive(st, to);
}

function arrive(st: State, to: number): ArriveEv[] {
  st.at = to;
  const ev: ArriveEv[] = [];
  st.contracts = st.contracts.filter((c) => {
    if (c.due < st.day) {
      ev.push({ t: 'late', good: c.good });
      return false;
    }
    if (c.to === to && st.hold[c.good]! >= c.qty) {
      const avg = st.paid[c.good]! / st.hold[c.good]!;
      st.hold[c.good]! -= c.qty;
      st.paid[c.good]! -= avg * c.qty;
      st.credits += c.pay;
      ev.push({ t: 'deliver', pay: c.pay, good: c.good, qty: c.qty });
      return false;
    }
    return true;
  });
  st.offers = makeOffers(st);
  look(st);
  st.peak = Math.max(st.peak, netWorth(st));
  if (st.day > DAYS) st.done = true;
  return ev;
}

export type JumpResult = { ok: false; why: 'fuel' | 'same' | 'done' } | { ok: true; enc: Encounter | null; ev: ArriveEv[] };

/** Travel to another system. Days pass on the way; an encounter may interrupt on arrival. */
export function jump(st: State, to: number): JumpResult {
  if (st.done) return { ok: false, why: 'done' };
  if (to === st.at) return { ok: false, why: 'same' };
  const f = fuelFor(st, st.at, to);
  if (st.fuel < f) return { ok: false, why: 'fuel' };
  st.fuel -= f;
  const d = daysFor(st, st.at, to);
  for (let k = 0; k < d; k++) tick(st);
  const sys = st.systems[to]!;
  const r = R(st);
  const pirate = sys.danger * DIFF[st.diff].pirate * (1 + used(st) / 120);
  if (r < pirate) {
    st.enc = { kind: 'pirate', demand: Math.round(Math.max(150, st.credits * 0.12 + used(st) * 12)), good: 0, qty: 0 };
  } else if (r < pirate + 0.08) {
    const good = Math.floor(R(st) * GOODS);
    st.enc = { kind: 'salvage', demand: 0, good, qty: 2 + Math.floor(R(st) * 6) };
  } else if (sys.econ === 5 && st.hold[7]! > 0) {
    st.enc = { kind: 'patrol', demand: st.hold[7]! * 120, good: 7, qty: st.hold[7]! };
  }
  if (st.enc) {
    st.dest = to;
    return { ok: true, enc: st.enc, ev: [] };
  }
  return { ok: true, enc: null, ev: arrive(st, to) };
}

export type Choice = 'pay' | 'fight' | 'flee' | 'take' | 'leave';
export interface Outcome {
  win: boolean;
  lost: number; // credits lost
  cargoLost: number;
  hull: number; // hull damage
  gained: number; // salvage taken
}

/** Resolve the current encounter. */
export function resolve(st: State, ch: Choice): { out: Outcome; ev: ArriveEv[] } {
  const e = st.enc!;
  const out: Outcome = { win: true, lost: 0, cargoLost: 0, hull: 0, gained: 0 };
  if (e.kind === 'pirate') {
    if (ch === 'pay') {
      out.lost = Math.min(st.credits, e.demand);
      st.credits -= out.lost;
    } else {
      const odds = ch === 'fight' ? 0.3 + st.ship.guns * 0.15 + st.ship.shield * 0.05 : 0.35 + st.ship.engine * 0.13;
      out.win = R(st) < odds;
      const dmg = Math.round((out.win ? 8 : 22) * (1 - st.ship.shield * 0.15) * (ch === 'flee' ? 0.6 : 1));
      out.hull = dmg;
      st.ship.hull = Math.max(5, st.ship.hull - dmg);
      if (!out.win) {
        // They take a share of the cargo.
        for (let g = 0; g < GOODS; g++) {
          const n = Math.ceil(st.hold[g]! * 0.4);
          if (!n) continue;
          const avg = st.paid[g]! / st.hold[g]!;
          st.hold[g]! -= n;
          st.paid[g]! -= avg * n;
          out.cargoLost += n;
        }
        const c = Math.min(st.credits, Math.round(st.credits * 0.05));
        st.credits -= c;
        out.lost = c;
      } else if (ch === 'fight') {
        const bounty = 200 + Math.round(R(st) * 300);
        st.credits += bounty;
        out.gained = bounty;
      }
    }
  } else if (e.kind === 'salvage') {
    if (ch === 'take') {
      const n = Math.min(e.qty, st.ship.cargo - used(st));
      st.hold[e.good]! += n;
      out.gained = n;
    }
  } else {
    // Patrol confiscates relics and fines you, unless you run.
    if (ch === 'pay') {
      out.lost = Math.min(st.credits, e.demand);
      st.credits -= out.lost;
      st.paid[7] = 0;
      out.cargoLost = st.hold[7]!;
      st.hold[7] = 0;
    } else {
      out.win = R(st) < 0.3 + st.ship.engine * 0.12;
      if (!out.win) {
        out.lost = Math.min(st.credits, e.demand * 2);
        st.credits -= out.lost;
        out.cargoLost = st.hold[7]!;
        st.hold[7] = 0;
        st.paid[7] = 0;
      }
    }
  }
  st.enc = null;
  const ev = arrive(st, st.dest);
  st.dest = -1;
  return { out, ev };
}

/** Rest a day in port (lets news play out). */
export function wait(st: State) {
  tick(st);
  st.offers = makeOffers(st);
  look(st);
  if (st.day > DAYS) st.done = true;
}

export const score = (st: State) => Math.max(0, netWorth(st));
export const RANKS = [0, 5000, 15000, 40000, 80000, 150000];
export const rankOf = (w: number) => RANKS.filter((r) => w >= r).length - 1;
