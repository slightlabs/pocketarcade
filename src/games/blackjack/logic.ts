/**
 * Blackjack against the dealer.
 *
 * - Six-deck shoe, reshuffled when three quarters have been dealt.
 * - Dealer stands on all 17s. Blackjack pays 3:2. Dealer peeks for
 *   blackjack with an Ace or ten showing.
 * - Double on any first two cards. Split a pair once (any two ten-value
 *   cards count as a pair); split Aces get one card each, and 21 after a
 *   split is not a blackjack.
 * - A session starts with 100 chips and lasts a fixed number of hands; the
 *   score is the chips you finish with.
 */
import { shuffle, type PlayingCard } from '../shared/cards';

export type Card = PlayingCard;
export const START_CHIPS = 100;
export const MIN_BET = 5;
export const DECKS = 6;

export function makeShoe(rng: () => number): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < DECKS; d++) for (let suit = 0; suit < 4; suit++) for (let rank = 1; rank <= 13; rank++) cards.push({ suit, rank, id: cards.length });
  return shuffle(cards, rng);
}

export const cardValue = (c: Card) => (c.rank === 1 ? 11 : Math.min(10, c.rank));

export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += cardValue(c);
    if (c.rank === 1) aces++;
  }
  while (total > 21 && aces) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 };
}

export const isBlackjack = (cards: Card[], split = false) => !split && cards.length === 2 && handValue(cards).total === 21;

export interface Hand {
  cards: Card[];
  bet: number;
  done: boolean;
  doubled: boolean;
  fromSplit: boolean;
}

export type Phase = 'bet' | 'player' | 'settled';
export type Result = 'blackjack' | 'win' | 'push' | 'lose' | 'bust';

export interface Table {
  shoe: Card[];
  dealer: Card[];
  hands: Hand[];
  active: number;
  chips: number;
  phase: Phase;
  results: Result[];
  /** Chips won or lost on the last settled round. */
  net: number;
}

export const newTable = (rng: () => number): Table => ({ shoe: makeShoe(rng), dealer: [], hands: [], active: 0, chips: START_CHIPS, phase: 'bet', results: [], net: 0 });

function take(t: Table, rng: () => number): Card {
  if (t.shoe.length < DECKS * 52 * 0.25) t.shoe = makeShoe(rng);
  return t.shoe.pop()!;
}

/** Start a round with a bet (taken from the chips). Settles at once on any blackjack. */
export function deal(t: Table, bet: number, rng: () => number): boolean {
  if (t.phase === 'player' || bet < MIN_BET || bet > t.chips) return false;
  t.chips -= bet;
  const p = [take(t, rng)];
  t.dealer = [take(t, rng)];
  p.push(take(t, rng));
  t.dealer.push(take(t, rng));
  t.hands = [{ cards: p, bet, done: false, doubled: false, fromSplit: false }];
  t.active = 0;
  t.results = [];
  t.net = 0;
  t.phase = 'player';
  const up = t.dealer[0]!;
  const dealerBj = isBlackjack(t.dealer) && (up.rank === 1 || cardValue(up) === 10);
  if (dealerBj || isBlackjack(p)) settle(t, rng, false);
  return true;
}

export const current = (t: Table) => t.hands[t.active];
export const canDouble = (t: Table) => t.phase === 'player' && current(t)!.cards.length === 2 && t.chips >= current(t)!.bet && !(current(t)!.fromSplit && current(t)!.cards[0]!.rank === 1);
export const canSplit = (t: Table) => {
  const h = current(t);
  return t.phase === 'player' && t.hands.length === 1 && !!h && h.cards.length === 2 && cardValue(h.cards[0]!) === cardValue(h.cards[1]!) && t.chips >= h.bet;
};

function advance(t: Table, rng: () => number) {
  while (t.active < t.hands.length && t.hands[t.active]!.done) t.active++;
  if (t.active >= t.hands.length) settle(t, rng, true);
}

export function hit(t: Table, rng: () => number): boolean {
  const h = current(t);
  if (t.phase !== 'player' || !h) return false;
  h.cards.push(take(t, rng));
  if (handValue(h.cards).total >= 21) h.done = true;
  advance(t, rng);
  return true;
}

export function stand(t: Table, rng: () => number): boolean {
  const h = current(t);
  if (t.phase !== 'player' || !h) return false;
  h.done = true;
  advance(t, rng);
  return true;
}

export function double(t: Table, rng: () => number): boolean {
  if (!canDouble(t)) return false;
  const h = current(t)!;
  t.chips -= h.bet;
  h.bet *= 2;
  h.doubled = true;
  h.cards.push(take(t, rng));
  h.done = true;
  advance(t, rng);
  return true;
}

export function split(t: Table, rng: () => number): boolean {
  if (!canSplit(t)) return false;
  const h = current(t)!;
  t.chips -= h.bet;
  const [a, b] = h.cards as [Card, Card];
  const aces = a.rank === 1;
  t.hands = [
    { cards: [a, take(t, rng)], bet: h.bet, done: aces, doubled: false, fromSplit: true },
    { cards: [b, take(t, rng)], bet: h.bet, done: aces, doubled: false, fromSplit: true },
  ];
  for (const x of t.hands) if (handValue(x.cards).total === 21) x.done = true;
  t.active = 0;
  advance(t, rng);
  return true;
}

/** Dealer draws to 17 (if any hand is still live), then every hand is paid. */
function settle(t: Table, rng: () => number, dealerPlays: boolean) {
  const live = t.hands.some((h) => handValue(h.cards).total <= 21);
  if (dealerPlays && live) while (handValue(t.dealer).total < 17) t.dealer.push(take(t, rng));
  const d = handValue(t.dealer).total;
  const dealerBj = isBlackjack(t.dealer);
  let net = 0;
  t.results = t.hands.map((h) => {
    const v = handValue(h.cards).total;
    const bj = isBlackjack(h.cards, h.fromSplit);
    let r: Result;
    if (v > 21) r = 'bust';
    else if (bj && !dealerBj) r = 'blackjack';
    else if (dealerBj && !bj) r = 'lose';
    else if (bj && dealerBj) r = 'push';
    else if (d > 21 || v > d) r = 'win';
    else if (v === d) r = 'push';
    else r = 'lose';
    const back = r === 'blackjack' ? h.bet + Math.floor(h.bet * 1.5) : r === 'win' ? h.bet * 2 : r === 'push' ? h.bet : 0;
    t.chips += back;
    net += back - h.bet;
    return r;
  });
  t.net = net;
  t.phase = 'settled';
}

export type Move = 'hit' | 'stand' | 'double' | 'split';

/** Basic strategy for six decks, dealer stands on 17. */
export function basicStrategy(cards: Card[], dealerUp: Card, allowDouble: boolean, allowSplit: boolean): Move {
  const up = cardValue(dealerUp);
  const { total, soft } = handValue(cards);
  const dbl = (m: Move): Move => (allowDouble ? m : 'hit');
  if (allowSplit && cards.length === 2 && cardValue(cards[0]!) === cardValue(cards[1]!)) {
    const v = cardValue(cards[0]!);
    if (v === 11 || v === 8) return 'split';
    if ((v === 2 || v === 3 || v === 7) && up <= 7) return 'split';
    if (v === 6 && up <= 6) return 'split';
    if (v === 9 && up !== 7 && up < 10) return 'split';
    if (v === 4 && (up === 5 || up === 6)) return 'split';
  }
  if (soft) {
    if (total >= 20) return 'stand';
    if (total === 19) return up === 6 && allowDouble ? 'double' : 'stand';
    if (total === 18) {
      if (up >= 2 && up <= 6) return allowDouble ? 'double' : 'stand';
      return up <= 8 ? 'stand' : 'hit';
    }
    if (total === 17) return up >= 3 && up <= 6 ? dbl('double') : 'hit';
    if (total >= 15) return up >= 4 && up <= 6 ? dbl('double') : 'hit';
    return up === 5 || up === 6 ? dbl('double') : 'hit';
  }
  if (total >= 17) return 'stand';
  if (total >= 13) return up <= 6 ? 'stand' : 'hit';
  if (total === 12) return up >= 4 && up <= 6 ? 'stand' : 'hit';
  if (total === 11) return dbl('double');
  if (total === 10) return up <= 9 ? dbl('double') : 'hit';
  if (total === 9) return up >= 3 && up <= 6 ? dbl('double') : 'hit';
  return 'hit';
}
