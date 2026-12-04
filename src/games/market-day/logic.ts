/**
 * Market Day rules: fifteen days of trading in a market town.
 *
 * - Four goods with their own usual price and how wildly it swings:
 *   grain (cheap, steady), cloth, glass, spice (dear, jumpy).
 * - Each morning prices drift. News arrives a few days ahead ("Festival in
 *   2 days: cloth in demand"), and when the day comes that good's price
 *   jumps or crashes for a day or two.
 * - Buying pushes today's price up and selling pushes it down, and there is a
 *   spread between buying and selling, so quick flips lose money: plan ahead.
 * - Spend on a bigger cart (more space) or a market stall (gold every
 *   morning). At the end, goods still in the cart are sold off at half price.
 * - Score: gold at the end. Pure and seeded, so a daily market is the same
 *   for everyone.
 */
import type { Difficulty } from '../shared/difficulty';

export const DAYS = 15;

export type GoodId = 'grain' | 'cloth' | 'glass' | 'spice';
export const GOODS: { id: GoodId; name: string; base: number; swing: number }[] = [
  { id: 'grain', name: 'Grain', base: 10, swing: 0.07 },
  { id: 'cloth', name: 'Cloth', base: 24, swing: 0.1 },
  { id: 'glass', name: 'Glass', base: 40, swing: 0.13 },
  { id: 'spice', name: 'Spice', base: 62, swing: 0.17 },
];

export const CARTS = [
  { space: 25, cost: 0 },
  { space: 40, cost: 150 },
  { space: 60, cost: 300 },
];
export const STALL = { cost: 220, income: 30 };
/** Each unit bought raises today's price this much; each unit sold lowers it. */
export const IMPACT = 0.012;
/** Buyers pay above the middle price and sellers get below it. */
export const SPREAD = 0.05;

export const SETTINGS: Record<Difficulty, { gold: number; lead: number; storm: number }> = {
  easy: { gold: 150, lead: 3, storm: 0.8 },
  normal: { gold: 100, lead: 2, storm: 1 },
  hard: { gold: 80, lead: 1, storm: 1.25 },
};

export interface MarketEvent {
  good: number;
  /** First day it takes effect. */
  day: number;
  days: number;
  mult: number;
  text: string;
  /** Which kind of news (index into NEWS), so the screen can word it in any language. */
  news: number;
}

export interface MarketState {
  day: number;
  gold: number;
  cargo: number[];
  /** Price each unit was bought at on average, for the "profit" hint. */
  paid: number[];
  cart: number;
  stall: boolean;
  /** Trend multiplier per good (drifts around 1). */
  trend: number[];
  /** Middle price this morning, before your trades. */
  morning: number[];
  /** Units bought minus sold today, per good. */
  pressure: number[];
  yesterday: number[];
  events: MarketEvent[];
  news: string[];
  done: boolean;
  difficulty: Difficulty;
  rng: () => number;
}

const NEWS: { up: boolean; text: (good: string) => string }[] = [
  { up: true, text: (g) => `festival, ${g} in demand` },
  { up: true, text: (g) => `a noble's wedding, ${g} wanted` },
  { up: true, text: (g) => `shortage of ${g}` },
  { up: false, text: (g) => `a caravan brings ${g}` },
  { up: false, text: (g) => `bumper harvest of ${g}` },
  { up: false, text: (g) => `ships unload ${g}` },
];

const when = (n: number) => (n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`);

/** A gaussian-ish random number (sum of uniforms). */
const noise = (rng: () => number) => (rng() + rng() + rng() - 1.5) * 1.15;

export function eventMult(s: MarketState, good: number, day: number): number {
  return s.events.filter((e) => e.good === good && day >= e.day && day < e.day + e.days).reduce((m, e) => m * e.mult, 1);
}

function setMorning(s: MarketState) {
  s.yesterday = s.morning.slice();
  s.morning = GOODS.map((g, i) => Math.max(1, Math.round(g.base * s.trend[i]! * eventMult(s, i, s.day))));
  s.pressure = GOODS.map(() => 0);
}

/** Maybe schedule news for a future day. */
function scheduleNews(s: MarketState) {
  const { lead, storm } = SETTINGS[s.difficulty];
  if (s.rng() > 0.75) return;
  const day = s.day + lead;
  if (day > DAYS) return;
  const good = Math.floor(s.rng() * GOODS.length);
  if (s.events.some((e) => e.good === good && e.day + e.days > s.day)) return;
  const kind = NEWS[Math.floor(s.rng() * NEWS.length)]!;
  const strength = (0.6 + s.rng() * 0.5) * storm;
  const mult = kind.up ? 1 + strength : 1 / (1 + strength);
  const text = kind.text(GOODS[good]!.name.toLowerCase());
  s.events.push({ good, day, days: 1 + Math.floor(s.rng() * 2), mult, text, news: NEWS.indexOf(kind) });
  s.news.push(`${when(lead)}: ${text}`);
}

export function createMarket(rng: () => number, difficulty: Difficulty = 'normal'): MarketState {
  const s: MarketState = {
    day: 1,
    gold: SETTINGS[difficulty].gold,
    cargo: GOODS.map(() => 0),
    paid: GOODS.map(() => 0),
    cart: 0,
    stall: false,
    trend: GOODS.map(() => 0.85 + rng() * 0.3),
    morning: GOODS.map(() => 0),
    pressure: GOODS.map(() => 0),
    yesterday: GOODS.map(() => 0),
    events: [],
    news: [],
    done: false,
    difficulty,
    rng,
  };
  // Some news is already known on the first morning.
  for (let k = 0; k < 2; k++) scheduleNews(s);
  setMorning(s);
  s.yesterday = s.morning.slice();
  return s;
}

/** Middle price right now, after today's trades. */
export const midPrice = (s: MarketState, i: number) => s.morning[i]! * (1 + IMPACT) ** s.pressure[i]!;
export const buyPrice = (s: MarketState, i: number) => Math.max(1, Math.round(midPrice(s, i) * (1 + SPREAD)));
export const sellPrice = (s: MarketState, i: number) => Math.max(1, Math.round(midPrice(s, i) * (1 - SPREAD)));
export const space = (s: MarketState) => CARTS[s.cart]!.space;
export const load = (s: MarketState) => s.cargo.reduce((a, b) => a + b, 0);

export function buy(s: MarketState, i: number): boolean {
  const p = buyPrice(s, i);
  if (s.done || s.gold < p || load(s) >= space(s)) return false;
  s.gold -= p;
  s.paid[i] = (s.paid[i]! * s.cargo[i]! + p) / (s.cargo[i]! + 1);
  s.cargo[i]!++;
  s.pressure[i]!++;
  return true;
}

export function sell(s: MarketState, i: number): boolean {
  if (s.done || s.cargo[i]! <= 0) return false;
  s.gold += sellPrice(s, i);
  s.cargo[i]!--;
  if (!s.cargo[i]) s.paid[i] = 0;
  s.pressure[i]!--;
  return true;
}

/** Buy as many as gold and space allow; returns how many. */
export function buyMax(s: MarketState, i: number): number {
  let n = 0;
  while (buy(s, i)) n++;
  return n;
}

export function sellAll(s: MarketState, i: number): number {
  let n = 0;
  while (sell(s, i)) n++;
  return n;
}

export function upgradeCart(s: MarketState): boolean {
  const next = CARTS[s.cart + 1];
  if (s.done || !next || s.gold < next.cost) return false;
  s.gold -= next.cost;
  s.cart++;
  return true;
}

export function buyStall(s: MarketState): boolean {
  if (s.done || s.stall || s.gold < STALL.cost) return false;
  s.gold -= STALL.cost;
  s.stall = true;
  return true;
}

/** Close the day: on the last day, sell what's left at half price. Otherwise prices move overnight. */
export function nextDay(s: MarketState): void {
  if (s.done) return;
  if (s.day >= DAYS) {
    s.gold += leftoverValue(s);
    s.cargo = s.cargo.map(() => 0);
    s.done = true;
    return;
  }
  s.day++;
  if (s.stall) s.gold += STALL.income;
  GOODS.forEach((g, i) => {
    // Drift, pulled back towards the usual price.
    s.trend[i] = Math.min(1.8, Math.max(0.55, s.trend[i]! ** 0.8 * Math.exp(noise(s.rng) * g.swing)));
  });
  s.news = [];
  scheduleNews(s);
  for (const e of s.events) if (e.day === s.day) s.news.unshift(`Today: ${e.text}`);
  setMorning(s);
}

export const leftoverValue = (s: MarketState) => s.cargo.reduce((n, q, i) => n + Math.floor((q * sellPrice(s, i)) / 2), 0);

/** Upcoming news the player knows about (already announced, not yet over). */
export function knownEvents(s: MarketState): MarketEvent[] {
  return s.events.filter((e) => e.day + e.days > s.day).sort((a, b) => a.day - b.day);
}
