import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { START_CHIPS, basicStrategy, canDouble, canSplit, deal, double, handValue, hit, isBlackjack, makeShoe, newTable, split, stand, type Card, type Table } from './logic';

let id = 9000;
const c = (rank: number, suit = 0): Card => ({ suit, rank, id: id++ });
/** A table whose shoe deals the given cards in order (player, dealer, player, dealer, …). */
const rigged = (order: Card[]): Table => {
  const t = newTable(createRng(1));
  t.shoe = [...makeShoe(createRng(2)).slice(0, 200), ...[...order].reverse()];
  return t;
};

describe('blackjack', () => {
  it('counts hands with soft aces', () => {
    expect(handValue([c(1), c(6)])).toEqual({ total: 17, soft: true });
    expect(handValue([c(1), c(6), c(10)])).toEqual({ total: 17, soft: false });
    expect(handValue([c(1), c(1), c(9)])).toEqual({ total: 21, soft: true });
    expect(handValue([c(13), c(12), c(2)])).toEqual({ total: 22, soft: false });
    expect(isBlackjack([c(1), c(12)])).toBe(true);
    expect(isBlackjack([c(1), c(12)], true)).toBe(false);
    expect(makeShoe(createRng(1))).toHaveLength(312);
  });

  it('pays a natural 3:2 at once', () => {
    const t = rigged([c(1), c(9), c(13), c(7)]);
    expect(deal(t, 10, createRng(3))).toBe(true);
    expect(t.phase).toBe('settled');
    expect(t.results).toEqual(['blackjack']);
    expect(t.chips).toBe(START_CHIPS + 15);
  });

  it('loses to a dealer blackjack without playing', () => {
    const t = rigged([c(10), c(1), c(9), c(13)]);
    deal(t, 20, createRng(3));
    expect(t.phase).toBe('settled');
    expect(t.results).toEqual(['lose']);
    expect(t.chips).toBe(START_CHIPS - 20);
  });

  it('dealer draws to 17 and pays a win', () => {
    // Player 10+8 = 18; dealer 10+6 draws a 3 to make 19 and wins.
    const t = rigged([c(10), c(10), c(8), c(6), c(3)]);
    deal(t, 10, createRng(3));
    stand(t, createRng(3));
    expect(handValue(t.dealer).total).toBe(19);
    expect(t.results).toEqual(['lose']);
    const u = rigged([c(10), c(10), c(9), c(6), c(13)]);
    deal(u, 10, createRng(3));
    stand(u, createRng(3));
    expect(u.results).toEqual(['win']);
    expect(u.chips).toBe(START_CHIPS + 10);
  });

  it('busts on going over 21', () => {
    const t = rigged([c(10), c(10), c(6), c(7), c(9)]);
    deal(t, 10, createRng(3));
    hit(t, createRng(3));
    expect(t.results).toEqual(['bust']);
    // Dealer doesn't draw when every hand is bust.
    expect(t.dealer).toHaveLength(2);
    expect(t.chips).toBe(START_CHIPS - 10);
  });

  it('doubles for one card and twice the stake', () => {
    const t = rigged([c(6), c(10), c(5), c(6), c(10), c(2)]);
    deal(t, 10, createRng(3));
    expect(canDouble(t)).toBe(true);
    double(t, createRng(3));
    expect(t.hands[0]!.cards).toHaveLength(3);
    expect(t.results).toEqual(['win']);
    expect(t.chips).toBe(START_CHIPS + 20);
  });

  it('splits a pair into two hands; split aces take one card each', () => {
    const t = rigged([c(8), c(10), c(8, 1), c(7), c(3), c(10)]);
    deal(t, 10, createRng(3));
    expect(canSplit(t)).toBe(true);
    split(t, createRng(3));
    expect(t.hands).toHaveLength(2);
    expect(t.chips).toBe(START_CHIPS - 20);
    expect(canSplit(t)).toBe(false);
    stand(t, createRng(3));
    stand(t, createRng(3));
    expect(t.phase).toBe('settled');

    const a = rigged([c(1), c(9), c(1, 2), c(7), c(13), c(5)]);
    deal(a, 10, createRng(3));
    split(a, createRng(3));
    expect(a.phase).toBe('settled');
    expect(a.hands.every((h) => h.cards.length === 2)).toBe(true);
    // A + K after a split is 21, not a blackjack: paid 1:1.
    expect(a.results[0]).toBe('win');
  });

  it('follows basic strategy for well-known spots', () => {
    expect(basicStrategy([c(10), c(6)], c(10), true, true)).toBe('hit');
    expect(basicStrategy([c(10), c(6)], c(6), true, true)).toBe('stand');
    expect(basicStrategy([c(6), c(5)], c(9), true, true)).toBe('double');
    expect(basicStrategy([c(6), c(5)], c(9), false, true)).toBe('hit');
    expect(basicStrategy([c(8), c(8, 1)], c(10), true, true)).toBe('split');
    expect(basicStrategy([c(1), c(7)], c(9), true, true)).toBe('hit');
    expect(basicStrategy([c(1), c(7)], c(7), true, true)).toBe('stand');
    expect(basicStrategy([c(10), c(2)], c(4), true, true)).toBe('stand');
  });

  it('refuses bets it can’t cover', () => {
    const t = newTable(createRng(1));
    expect(deal(t, 2, createRng(1))).toBe(false);
    expect(deal(t, START_CHIPS + 5, createRng(1))).toBe(false);
  });
});
