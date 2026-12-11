import { shuffle } from '../shared/iq/rules';

/** Triad: three cards where each feature is all alike or all different. */
export type Card = [colour: number, shape: number, count: number, fill: number];
export const isTriad = (a: Card, b: Card, c: Card) => a.every((v, i) => (v + b[i]! + c[i]!) % 3 === 0);
/** The one card that makes a triad with two others. */
export const third = (a: Card, b: Card): Card => a.map((v, i) => (6 - v - b[i]!) % 3) as Card;
export const sameCard = (a: Card, b: Card) => a.every((v, i) => v === b[i]);

/** Every triad among the cards, as places in the list. */
export function triads(cards: Card[]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) for (let k = j + 1; k < cards.length; k++) if (isTriad(cards[i]!, cards[j]!, cards[k]!)) out.push([i, j, k]);
  return out;
}
/** Every card with the first few features free and the rest fixed. */
export function deck(features: number): Card[] {
  return Array.from({ length: 3 ** features }, (_, n) => [0, 1, 2, 3].map((i) => (i < features ? Math.floor(n / 3 ** i) % 3 : 0)) as Card);
}

export interface Band {
  mode: 'find' | 'make';
  features: number;
  /** Cards on the table, or pairs to finish. */
  cards: number;
  triads: number;
}
export function bandFor(level: number): Band {
  // Six cards with two features always hold at least two triads.
  if (level < 4) return { mode: 'find', features: 2, cards: level < 2 ? 5 : 6, triads: level < 2 ? 1 : 2 };
  if (level % 4 === 0) return { mode: 'make', features: level < 14 ? 3 : 4, cards: level < 14 ? 4 : 5, triads: 0 };
  if (level < 10) return { mode: 'find', features: 3, cards: 9, triads: 2 };
  if (level < 15) return { mode: 'find', features: 3, cards: 9, triads: 4 };
  if (level < 23) return { mode: 'find', features: 4, cards: 9, triads: 2 };
  return { mode: 'find', features: 4, cards: 12, triads: 4 };
}
/** Cards holding exactly the right number of triads. */
export function makeTable(rng: () => number, b: Band): Card[] {
  const all = deck(b.features);
  for (;;) {
    const cards = shuffle(rng, all).slice(0, b.cards);
    if (triads(cards).length === b.triads) return cards;
  }
}
export function makePairs(rng: () => number, b: Band): [Card, Card][] {
  const all = deck(b.features);
  return Array.from({ length: b.cards }, () => shuffle(rng, all).slice(0, 2) as [Card, Card]);
}

export const starsFor = (wrong: number) => Math.max(0, 3 - wrong);
