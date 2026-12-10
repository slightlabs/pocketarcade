/**
 * Spare Change: run the till and give each customer the right change.
 *
 * - Eight customers a round. Each buys something and pays; tap coins and notes
 *   to make the change, then Give.
 * - Right change scores; the fewest coins possible scores a bonus.
 * - Every answer shows the shopkeeper's way to work it out: count up from the
 *   price to what was paid, a coin at a time, and the fewest coins it takes.
 * - No currency: plain amounts, so it works anywhere.
 */
import type { Difficulty } from '../shared/difficulty';

export const CUSTOMERS = 8;

export interface Level {
  coins: number[];
  /** Price range, inclusive. */
  price: [number, number];
  /** Notes customers pay with, smallest first: they pay the first one above the price. */
  pays: number[];
}

export const LEVELS: Record<Difficulty, Level> = {
  easy: { coins: [1, 2, 5, 10], price: [3, 19], pays: [10, 20] },
  normal: { coins: [1, 2, 5, 10, 20, 50], price: [6, 95], pays: [20, 50, 100] },
  hard: { coins: [1, 2, 5, 10, 20, 50, 100, 200], price: [27, 480], pays: [50, 100, 200, 500] },
};

export interface Sale {
  price: number;
  paid: number;
  /** Basket days: the prices that add up to `price`. */
  items?: number[];
  /** Helpful customers add a small coin so the change comes out rounder. */
  extra?: number;
  /** Low-till days: how many of each coin are left (missing means plenty). */
  stock?: Record<number, number>;
}

export const changeOf = (s: Sale) => s.paid - s.price;

export function makeSale(rng: () => number, diff: Difficulty): Sale {
  const { price: [lo, hi], pays } = LEVELS[diff];
  for (;;) {
    const price = lo + Math.floor(rng() * (hi - lo + 1));
    // Usually the smallest note that covers it; sometimes a bigger one, for more change.
    const covers = pays.filter((p) => p > price);
    if (!covers.length) continue;
    const paid = covers.length > 1 && rng() < 0.25 ? covers[1]! : covers[0]!;
    return { price, paid };
  }
}

/** Fewest coins making `amount` from a limited till, largest first; null if it can't be made. */
export function fewestWith(amount: number, coins: number[], stock?: Record<number, number>): number[] | null {
  if (!stock) return fewest(amount, coins);
  // Bounded coin change, small amounts: best[v] = fewest coins for v.
  let best: (number[] | null)[] = [[]];
  for (let v = 1; v <= amount; v++) best[v] = null;
  for (const c of coins) {
    const limit = stock[c];
    if (limit === undefined) {
      // Plenty of this coin: unbounded, in place.
      for (let v = c; v <= amount; v++) {
        const from = best[v - c];
        if (from && (!best[v] || best[v]!.length > from.length + 1)) best[v] = [...from, c];
      }
      continue;
    }
    for (let k = 0; k < Math.min(limit, Math.floor(amount / c)); k++) {
      const next = [...best];
      for (let v = c; v <= amount; v++) {
        const from = best[v - c];
        if (from && (!next[v] || next[v]!.length > from.length + 1)) next[v] = [...from, c];
      }
      best = next;
    }
  }
  const out = best[amount];
  return out ? [...out].sort((a, b) => b - a) : null;
}

/** Fewest coins making `amount`, largest first (these coin sets are greedy-safe). */
export function fewest(amount: number, coins: number[]): number[] {
  const out: number[] = [];
  let left = amount;
  for (const c of [...coins].sort((a, b) => b - a)) {
    while (left >= c) {
      out.push(c);
      left -= c;
    }
  }
  return out;
}

/**
 * Count up from the price to what was paid, the way a shopkeeper does: the
 * fewest coins, smallest first, so each step lands on a rounder number
 * (81 → 83 → 85 → 90 → 100).
 */
export function countUp(sale: Sale, coins: number[]): { coin: number; to: number }[] {
  let at = sale.price;
  return (fewestWith(changeOf(sale), coins, sale.stock) ?? [])
    .reverse()
    .map((coin) => ({ coin, to: (at += coin) }));
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Points for an answer: right change scores, the fewest coins scores a bonus. */
export function judge(sale: Sale, given: number[], coins: number[]): { right: boolean; fewestCoins: boolean; points: number } {
  const right = sum(given) === changeOf(sale);
  const fewestCoins = right && given.length === (fewestWith(changeOf(sale), coins, sale.stock) ?? []).length;
  return { right, fewestCoins, points: right ? 10 + (fewestCoins ? 5 : 0) : 0 };
}

/** Group coins for display: [[20, 2], [5, 1]], biggest first. */
export function grouped(given: number[]): [number, number][] {
  const m = new Map<number, number>();
  for (const c of given) m.set(c, (m.get(c) ?? 0) + 1);
  return [...m].sort((a, b) => b[0] - a[0]);
}

// ---------------------------------------------------------------- Corner Shop

export type Twist = 'basket' | 'extra' | 'low';
export type Shop = 'sweets' | 'bakery' | 'toys' | 'market' | 'books' | 'cinema';
export interface Day {
  shop: Shop;
  level: Difficulty;
  customers: number;
  twists: Twist[];
}
export const DAYS: Day[] = [
  { shop: 'sweets', level: 'easy', customers: 5, twists: [] },
  { shop: 'sweets', level: 'easy', customers: 6, twists: ['basket'] },
  { shop: 'bakery', level: 'normal', customers: 6, twists: [] },
  { shop: 'bakery', level: 'normal', customers: 6, twists: ['basket'] },
  { shop: 'toys', level: 'normal', customers: 6, twists: ['extra'] },
  { shop: 'toys', level: 'normal', customers: 7, twists: ['low'] },
  { shop: 'market', level: 'normal', customers: 7, twists: ['basket', 'extra'] },
  { shop: 'market', level: 'normal', customers: 7, twists: ['basket', 'low'] },
  { shop: 'books', level: 'hard', customers: 6, twists: [] },
  { shop: 'books', level: 'hard', customers: 7, twists: ['extra', 'low'] },
  { shop: 'cinema', level: 'hard', customers: 7, twists: ['basket', 'extra'] },
  { shop: 'cinema', level: 'hard', customers: 8, twists: ['basket', 'extra', 'low'] },
];

/** A customer on a shop day: twists take turns so each one comes up. */
export function makeDaySale(rng: () => number, day: Day, k: number): Sale {
  const sale = makeSale(rng, day.level);
  const coins = LEVELS[day.level].coins;
  const twist = day.twists.length && k % 2 === 1 ? day.twists[((k - 1) / 2) % day.twists.length]! : null;
  if (twist === 'basket') {
    // Split the price into two or three items.
    const n = sale.price >= 6 && rng() < 0.5 ? 3 : 2;
    const items: number[] = [];
    let left = sale.price;
    for (let i = n - 1; i > 0; i--) {
      const it = 1 + Math.floor(rng() * Math.max(1, left - i - 1));
      items.push(it);
      left -= it;
    }
    items.push(left);
    if (items.every((v) => v > 0)) sale.items = items;
  } else if (twist === 'extra') {
    // The customer adds a coin or two so the change comes out round (a multiple of 5, or of 10 if it already was).
    const step = (sale.paid - sale.price) % 5 ? 5 : 10;
    const small = coins.filter((c) => c < 100 && c < sale.price);
    const sums = [...new Set([...small, ...small.flatMap((a) => small.map((b) => a + b))])].sort((a, b) => a - b);
    const e = sums.find((v) => v < sale.price && (sale.paid + v - sale.price) % step === 0);
    if (e) {
      sale.extra = e;
      sale.paid += e;
    }
  } else if (twist === 'low') {
    // The coin the easy answer leans on most has run out, if the change can still be made without it.
    const easy = fewest(changeOf(sale), coins);
    const counts = new Map<number, number>();
    easy.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1));
    for (const [c] of [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])) {
      if (c === 1) continue;
      const stock = { [c]: 0 };
      if (fewestWith(changeOf(sale), coins, stock)) {
        sale.stock = stock;
        break;
      }
    }
  }
  return sale;
}

/** Stars for a day: every customer right with mostly fewest coins is three; a slip is two; half right is one. */
export function dayStars(day: Day, right: number, fewestCount: number): number {
  if (right === day.customers && fewestCount * 2 >= day.customers) return 3;
  if (right >= day.customers - 1) return 2;
  return right * 2 >= day.customers ? 1 : 0;
}
