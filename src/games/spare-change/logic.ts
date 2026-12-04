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
  return fewest(changeOf(sale), coins)
    .reverse()
    .map((coin) => ({ coin, to: (at += coin) }));
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Points for an answer: right change scores, the fewest coins scores a bonus. */
export function judge(sale: Sale, given: number[], coins: number[]): { right: boolean; fewestCoins: boolean; points: number } {
  const right = sum(given) === changeOf(sale);
  const fewestCoins = right && given.length === fewest(changeOf(sale), coins).length;
  return { right, fewestCoins, points: right ? 10 + (fewestCoins ? 5 : 0) : 0 };
}

/** Group coins for display: [[20, 2], [5, 1]], biggest first. */
export function grouped(given: number[]): [number, number][] {
  const m = new Map<number, number>();
  for (const c of given) m.set(c, (m.get(c) ?? 0) + 1);
  return [...m].sort((a, b) => b[0] - a[0]);
}
