/**
 * Crazy Eights for three: you (seat 0) and two computer players (1 left,
 * 2 right), taking turns 0 → 1 → 2.
 *
 * - Five cards each; the rest is the stock, one card turned up to start
 *   (an 8 there is buried and another turned).
 * - Play a card matching the top card's suit or rank. Eights are wild: play
 *   one any time and name the next suit.
 * - With nothing to play, draw until you can (if the stock runs out, the
 *   discards are shuffled back in; if there's still nothing, pass).
 * - First to empty their hand wins the round and scores the cards left in
 *   the others' hands: 8 = 50, K/Q/J = 10, A = 1, others face value.
 * - The game ends when anyone reaches 100.
 */
import type { Difficulty } from '../shared/difficulty';
import { shuffle, shuffledDeck, type PlayingCard } from '../shared/cards';

export type Card = PlayingCard;
export const PLAYERS = 3;
export const HAND = 5;
export const TARGET = 100;

export interface EightsState {
  hands: Card[][];
  stock: Card[];
  discard: Card[];
  /** The suit to follow (differs from the top card after an 8). */
  suit: number;
  turn: number;
}

export const top = (s: EightsState) => s.discard[s.discard.length - 1]!;
export const canPlay = (s: EightsState, c: Card) => c.rank === 8 || c.suit === s.suit || c.rank === top(s).rank;
export const playable = (s: EightsState, seat: number) => s.hands[seat]!.filter((c) => canPlay(s, c));

export function deal(rng: () => number): EightsState {
  const deck = shuffledDeck(rng);
  const hands = Array.from({ length: PLAYERS }, () => deck.splice(0, HAND));
  // Don't start on an 8: bury it in the stock.
  let first = deck.shift()!;
  while (first.rank === 8) {
    deck.splice(Math.floor(rng() * deck.length), 0, first);
    first = deck.shift()!;
  }
  hands.forEach(sortHand);
  return { hands, stock: deck, discard: [first], suit: first.suit, turn: 0 };
}

export function sortHand(hand: Card[]): Card[] {
  return hand.sort((a, b) => (a.rank === 8 ? 1 : 0) - (b.rank === 8 ? 1 : 0) || a.suit - b.suit || a.rank - b.rank);
}

export function play(s: EightsState, seat: number, card: Card, suit?: number): boolean {
  const hand = s.hands[seat]!;
  const i = hand.findIndex((c) => c.id === card.id);
  if (i < 0 || seat !== s.turn || !canPlay(s, card)) return false;
  hand.splice(i, 1);
  s.discard.push(card);
  s.suit = card.rank === 8 && suit !== undefined ? suit : card.suit;
  s.turn = (s.turn + 1) % PLAYERS;
  return true;
}

/** Draw one card for the player to move. Returns it, or null if none are left anywhere. */
export function draw(s: EightsState, rng: () => number): Card | null {
  if (!s.stock.length && s.discard.length > 1) {
    const keep = s.discard.pop()!;
    s.stock = shuffle(s.discard, rng);
    s.discard = [keep];
  }
  const c = s.stock.pop();
  if (!c) return null;
  s.hands[s.turn]!.push(c);
  return c;
}

/** Nothing playable and nothing to draw: skip the turn. */
export function pass(s: EightsState): void {
  s.turn = (s.turn + 1) % PLAYERS;
}

export const cardPoints = (c: Card) => (c.rank === 8 ? 50 : c.rank >= 11 ? 10 : c.rank);

/** Points the winner of a round collects. */
export const roundPoints = (s: EightsState, winner: number) => s.hands.reduce((t, h, i) => t + (i === winner ? 0 : h.reduce((u, c) => u + cardPoints(c), 0)), 0);

export const winner = (s: EightsState) => s.hands.findIndex((h) => h.length === 0);

/** Most-held suit (not counting 8s), for naming after an 8. */
export function favouriteSuit(hand: Card[], rng: () => number): number {
  const counts = [0, 0, 0, 0];
  for (const c of hand) if (c.rank !== 8) counts[c.suit]! += 1 + c.rank / 100;
  const best = Math.max(...counts);
  return best > 0 ? counts.indexOf(best) : Math.floor(rng() * 4);
}

/**
 * What a computer player does: a card (with a suit for an 8) or 'draw'.
 * `lacking` lists suits each player is known to be out of (they drew on it).
 */
export function cpuChoose(s: EightsState, seat: number, level: Difficulty, rng: () => number, lacking: Set<number>[] = []): { card: Card; suit?: number } | 'draw' {
  const options = playable(s, seat);
  if (!options.length) return 'draw';
  const hand = s.hands[seat]!;
  if (level === 'easy') {
    const card = options[Math.floor(rng() * options.length)]!;
    return { card, suit: card.rank === 8 ? Math.floor(rng() * 4) : undefined };
  }
  const plain = options.filter((c) => c.rank !== 8);
  const next = (seat + 1) % PLAYERS;
  const nextLow = s.hands[next]!.length <= 2;
  const suitCount = (suit: number) => hand.filter((c) => c.suit === suit && c.rank !== 8).length;
  const rest = (card: Card) => hand.filter((c) => c.id !== card.id);
  const pickSuit = (card: Card) => {
    if (level === 'hard') {
      // Name a suit the next player is known to lack, if we hold any of it.
      const gap = [0, 1, 2, 3].filter((x) => lacking[next]?.has(x) && suitCount(x) > 0);
      if (gap.length) return gap.sort((a, b) => suitCount(b) - suitCount(a))[0]!;
    }
    return favouriteSuit(rest(card), rng);
  };
  if (plain.length) {
    // Prefer staying in our long suit, shedding high cards first.
    const scored = plain.map((c) => {
      let v = suitCount(c.suit) * 10 + cardPoints(c);
      // Changing suit by rank into one we hold lots of is good too.
      if (c.suit !== s.suit) v += suitCount(c.suit) * 4;
      if (level === 'hard' && lacking[next]?.has(c.suit)) v += 25;
      return { c, v };
    });
    scored.sort((a, b) => b.v - a.v);
    // With the next player nearly out, an 8 to switch them off their suit can be better.
    const eight = options.find((c) => c.rank === 8);
    if (eight && nextLow && level === 'hard' && !lacking[next]?.has(scored[0]!.c.suit)) return { card: eight, suit: pickSuit(eight) };
    return { card: scored[0]!.c };
  }
  const card = options[0]!;
  return { card, suit: pickSuit(card) };
}

/** Site score: your points, plus 100 for winning the game. */
export const finalScore = (totals: number[]) => totals[0]! + (totals[0]! >= Math.max(...totals) ? 100 : 0);
export const gameOver = (totals: number[]) => totals.some((t) => t >= TARGET);
