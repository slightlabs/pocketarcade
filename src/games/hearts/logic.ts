/**
 * Hearts for four: you (seat 0, south) and three computer players
 * (1 west, 2 north, 3 east), playing clockwise 0 → 1 → 2 → 3.
 *
 * - Each hand, pass three cards: left, right, across, then no pass.
 * - The 2♣ leads the first trick. Follow suit if you can. Hearts can't be
 *   led until one has been played (unless you hold only hearts). No hearts
 *   or Q♠ on the first trick unless you have nothing else.
 * - Hearts are 1 point each and the Q♠ is 13. Taking all of them (shooting
 *   the moon) gives everyone else 26 instead.
 * - The game ends when someone reaches the target (50); lowest total wins.
 */
import type { Difficulty } from '../shared/difficulty';
import { shuffledDeck, type PlayingCard } from '../shared/cards';

export type Card = PlayingCard;
export const SPADES = 0;
export const HEARTS = 1;
export const CLUBS = 3;
export const TARGET = 50;
export type PassDir = 'left' | 'right' | 'across' | 'none';

/** Card strength within a suit: Ace high. */
export const power = (c: Card) => (c.rank === 1 ? 14 : c.rank);
export const isQueen = (c: Card) => c.suit === SPADES && c.rank === 12;
/** The Q♠'s id in a shared-module deck (suit × 13 + rank − 1). */
export const QUEEN_ID = SPADES * 13 + 12 - 1;
export const penalty = (c: Card) => (c.suit === HEARTS ? 1 : isQueen(c) ? 13 : 0);
const is2Clubs = (c: Card) => c.suit === CLUBS && c.rank === 2;

export const passDir = (hand: number): PassDir => (['left', 'right', 'across', 'none'] as const)[hand % 4]!;
/** Who a player passes to. */
export const passTarget = (seat: number, dir: PassDir) => (dir === 'left' ? (seat + 1) % 4 : dir === 'right' ? (seat + 3) % 4 : dir === 'across' ? (seat + 2) % 4 : seat);

export function sortHand(hand: Card[]): Card[] {
  const order = [CLUBS, 2, SPADES, HEARTS];
  return hand.sort((a, b) => order.indexOf(a.suit) - order.indexOf(b.suit) || power(a) - power(b));
}

export function dealHands(rng: () => number): Card[][] {
  const deck = shuffledDeck(rng);
  return [0, 1, 2, 3].map((p) => sortHand(deck.slice(p * 13, p * 13 + 13)));
}

export interface Play {
  seat: number;
  card: Card;
}

export interface TrickState {
  hands: Card[][];
  trick: Play[];
  heartsBroken: boolean;
  /** Tricks played so far this hand. */
  tricks: number;
  /** Cards taken per seat this hand. */
  taken: Card[][];
}

export function legalPlays(s: TrickState, seat: number): Card[] {
  const hand = s.hands[seat]!;
  if (s.tricks === 0 && !s.trick.length) {
    const two = hand.find(is2Clubs);
    if (two) return [two];
  }
  if (s.trick.length) {
    const lead = s.trick[0]!.card.suit;
    const follow = hand.filter((c) => c.suit === lead);
    if (follow.length) return follow;
    if (s.tricks === 0) {
      const clean = hand.filter((c) => !penalty(c));
      if (clean.length) return clean;
    }
    return hand;
  }
  if (!s.heartsBroken) {
    const nonHearts = hand.filter((c) => c.suit !== HEARTS);
    if (nonHearts.length) return nonHearts;
  }
  return hand;
}

/** The seat that wins a finished trick. */
export function trickWinner(trick: Play[]): number {
  const lead = trick[0]!.card.suit;
  let best = trick[0]!;
  for (const p of trick) if (p.card.suit === lead && power(p.card) > power(best.card)) best = p;
  return best.seat;
}

export function playCard(s: TrickState, seat: number, card: Card): void {
  const hand = s.hands[seat]!;
  hand.splice(
    hand.findIndex((c) => c.id === card.id),
    1,
  );
  s.trick.push({ seat, card });
  if (card.suit === HEARTS) s.heartsBroken = true;
}

/** Close a full trick: give the cards to the winner. Returns the winner. */
export function finishTrick(s: TrickState): number {
  const w = trickWinner(s.trick);
  s.taken[w]!.push(...s.trick.map((p) => p.card));
  s.trick = [];
  s.tricks++;
  return w;
}

/** Points per seat for a finished hand, with shooting the moon. */
export function handPoints(taken: Card[][]): { points: number[]; moon: number } {
  const raw = taken.map((cards) => cards.reduce((t, c) => t + penalty(c), 0));
  const moon = raw.findIndex((p) => p === 26);
  if (moon >= 0) return { points: raw.map((_, i) => (i === moon ? 0 : 26)), moon };
  return { points: raw, moon: -1 };
}

// ---------------------------------------------------------------- computer

/** Three cards to pass. */
export function cpuPass(hand: Card[], level: Difficulty, rng: () => number): Card[] {
  if (level === 'easy') {
    const copy = [...hand];
    const out: Card[] = [];
    for (let k = 0; k < 3; k++) out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]!);
    return out;
  }
  // Danger: the queen, high spades with few spade guards, high hearts, then high cards.
  const spades = hand.filter((c) => c.suit === SPADES).length;
  const danger = (c: Card) => {
    if (isQueen(c)) return spades >= 5 && level === 'hard' ? 10 : 100;
    if (c.suit === SPADES && power(c) > 12) return spades >= 5 ? 5 : 90;
    let d = power(c) * (c.suit === HEARTS ? 3 : 2);
    // Hard: prefer emptying a short suit to be able to discard later.
    if (level === 'hard' && c.suit !== SPADES) {
      const n = hand.filter((x) => x.suit === c.suit).length;
      if (n <= 2) d += 25;
    }
    if (is2Clubs(c)) d -= 50;
    return d;
  };
  return [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, 3);
}

export interface Seen {
  /** Ids of every card played so far this hand. */
  played: Set<number>;
}

/** Choose a card for a computer player. */
export function cpuPlay(s: TrickState, seat: number, level: Difficulty, rng: () => number, seen: Seen): Card {
  const legal = legalPlays(s, seat);
  if (legal.length === 1 || level === 'easy') return legal[Math.floor(rng() * legal.length)]!;
  const byPower = [...legal].sort((a, b) => power(a) - power(b));
  const queenOut = seen.played.has(QUEEN_ID) || s.trick.some((p) => isQueen(p.card));
  const hand = s.hands[seat]!;

  // Leading.
  if (!s.trick.length) {
    // Hard: run spades low to flush the queen when we don't hold it or the A/K.
    if (level === 'hard' && !queenOut) {
      const spades = legal.filter((c) => c.suit === SPADES);
      const holdsDanger = hand.some((c) => c.suit === SPADES && power(c) >= 12);
      if (spades.length && !holdsDanger) return spades.sort((a, b) => power(a) - power(b))[0]!;
    }
    // Otherwise lead the lowest card of the suit where it's lowest, avoiding high spades.
    const safe = byPower.filter((c) => !(c.suit === SPADES && power(c) >= 12));
    return (safe.length ? safe : byPower)[0]!;
  }

  const lead = s.trick[0]!.card.suit;
  const winning = s.trick.filter((p) => p.card.suit === lead).reduce((a, b) => (power(b.card) > power(a.card) ? b : a));
  const trickPoints = s.trick.reduce((t, p) => t + penalty(p.card), 0);
  const following = legal[0]!.suit === lead;
  const last = s.trick.length === 3;

  if (following) {
    const under = byPower.filter((c) => power(c) < power(winning.card));
    // Never drop the queen on our own trick if we can help it.
    const notQueen = (list: Card[]) => list.filter((c) => !isQueen(c));
    if (last && trickPoints === 0 && !(lead === SPADES && !queenOut)) {
      // Safe to take it: win high to keep low cards for later.
      const top = notQueen(byPower);
      return (top.length ? top : byPower)[top.length ? top.length - 1 : byPower.length - 1]!;
    }
    if (under.length) {
      // Highest card that still loses (the queen goes under a K or A happily).
      return under[under.length - 1]!;
    }
    // Must win: if last, play the highest; else the lowest (others may still go higher).
    const pool = notQueen(byPower);
    const list = pool.length ? pool : byPower;
    return last ? list[list.length - 1]! : list[0]!;
  }

  // Can't follow: dump the queen, then high spades, then the highest heart, then the highest card.
  const queen = legal.find(isQueen);
  if (queen) return queen;
  if (!queenOut) {
    const bigSpade = legal.filter((c) => c.suit === SPADES && power(c) > 12).sort((a, b) => power(b) - power(a))[0];
    if (bigSpade) return bigSpade;
  }
  const hearts = legal.filter((c) => c.suit === HEARTS).sort((a, b) => power(b) - power(a));
  if (hearts.length) return hearts[0]!;
  return byPower[byPower.length - 1]!;
}

/** Final score for the site: fewer points is better, winning adds 100. */
export function finalScore(totals: number[]): number {
  const mine = totals[0]!;
  const won = totals.every((t, i) => i === 0 || mine <= t);
  return Math.max(0, 130 - mine) + (won ? 100 : 0);
}

export const gameOver = (totals: number[]) => totals.some((t) => t >= TARGET);
