import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import type { Difficulty } from '../shared/difficulty';
import {
  beats,
  bidOptions,
  call,
  chooseCall,
  chooseCard,
  chooseIndicator,
  createMatch,
  finishHand,
  handResult,
  isLegal,
  layIndicator,
  legal,
  matchScore,
  newDeck,
  play,
  points,
  resolve,
  STONES,
  stakes,
  startHand,
  type Card,
  type Hand,
  type Suit,
} from './logic';

const c = (suit: Suit, rank: number): Card => ({ suit, rank });

/** A hand in play with chosen cards: seat 1 calls `bid` with trumps `trump`; seat 0 leads (dealer is 3). */
function setup(hands: Card[][], trump: Suit, indicator: Card, bid = 160): Hand {
  const h = startHand(3, createRng(1));
  h.hands = hands.map((x) => x.slice());
  h.rest = [[], [], [], []];
  h.stage = 'play';
  h.trumper = 1;
  h.bidder = 1;
  h.bid = bid;
  h.trump = trump;
  h.indicator = indicator;
  h.leader = 0;
  h.turn = 0;
  return h;
}

/** Bid, lay and play a whole hand with computer players. Returns false if it was thrown in or spoilt. */
function playOut(h: Hand, level: Difficulty, rng: () => number): boolean {
  while (h.stage === 'bid4' || h.stage === 'bid8' || h.stage === 'indicator') {
    if (h.stage === 'indicator') layIndicator(h, chooseIndicator(h));
    else call(h, h.turn, chooseCall(h, h.turn, level, rng));
  }
  if (h.stage !== 'play') return false;
  while (h.stage === 'play') {
    const p = h.turn;
    const card = chooseCard(h, p, level, rng);
    expect(isLegal(h, p, card)).toBe(true);
    if (play(h, p, card)) resolve(h);
  }
  return true;
}

describe('304', () => {
  it('has 304 points in the deck and ranks J 9 A 10 K Q 8 7', () => {
    expect(newDeck().reduce((t, x) => t + points(x), 0)).toBe(304);
    expect(beats(c(0, 11), c(0, 9), 0, -1)).toBe(true);
    expect(beats(c(0, 9), c(0, 14), 0, -1)).toBe(true);
    expect(beats(c(0, 10), c(0, 13), 0, -1)).toBe(true);
    expect(beats(c(0, 8), c(0, 7), 0, -1)).toBe(true);
    expect(beats(c(1, 7), c(0, 11), 0, 1)).toBe(true);
  });

  it('runs four-card bidding with the partner and under-200 rules', () => {
    const h = startHand(3, createRng(2)); // seat 0 bids first
    expect(bidOptions(h, 0)[0]).toBe(160);
    expect(bidOptions(h, 0).at(-1)).toBe(240);
    call(h, 0, 160);
    expect(h.turn).toBe(1);
    call(h, 1, 0);
    // Partner of the high bidder: only 200 or more.
    expect(bidOptions(h, 2)[0]).toBe(200);
    call(h, 2, 0);
    call(h, 3, 170);
    // Seat 0 has spoken: can't go under 200 again.
    expect(bidOptions(h, 0)[0]).toBe(200);
    call(h, 0, 200);
    expect(h.turn).toBe(3); // seats 1 and 2 have passed
    call(h, 3, 0);
    expect(h.stage).toBe('indicator');
    expect(h.trumper).toBe(0);
    expect(h.bid).toBe(200);
  });

  it('throws the hand in when everyone passes', () => {
    const rng = createRng(3);
    const m = createMatch(rng, 'normal');
    const dealer = m.hand.dealer;
    for (let k = 0; k < 4; k++) call(m.hand, m.hand.turn, 0);
    expect(m.hand.stage).toBe('thrown');
    expect(finishHand(m, rng)).toBeNull();
    expect(m.hand.dealer).toBe((dealer + 1) % 4);
    expect(m.stones).toEqual([STONES, STONES]);
  });

  it('lays a secret trump card, deals four more, then offers 250+', () => {
    const h = startHand(3, createRng(4));
    call(h, 0, 160);
    for (let k = 0; k < 3; k++) call(h, h.turn, 0);
    const ind = h.hands[0]![0]!;
    layIndicator(h, ind);
    expect(h.trump).toBe(ind.suit);
    expect(h.hands[0]).toHaveLength(7);
    expect(h.hands[1]).toHaveLength(8);
    expect(h.stage).toBe('bid8');
    expect(bidOptions(h, 0)[0]).toBe(250);
    call(h, 0, 0);
    call(h, 1, 260);
    expect(bidOptions(h, 3)).toEqual([]); // can't top a partner's eight-card bid
    call(h, 2, 0);
    call(h, 3, 0);
    // Seat 1 takes over; the old trump card goes home.
    expect(h.stage).toBe('indicator');
    expect(h.trumper).toBe(1);
    expect(h.hands[0]).toHaveLength(8);
    expect(h.indicator).toBeNull();
  });

  it('plays face down when void, and only reveals trumps on a cut', () => {
    const h = setup(
      [
        [c(0, 7), c(0, 8)],
        [c(1, 7), c(2, 7)],
        [c(0, 9), c(3, 8)],
        [c(0, 10), c(3, 9)],
      ],
      1,
      c(1, 11),
    );
    // Trumper (seat 1) is void in spades: may discard a non-trump or cut with the trump card, not a trump from hand.
    play(h, 0, c(0, 7));
    expect(legal(h, 1)).toEqual([c(2, 7), c(1, 11)]);
    play(h, 1, c(2, 7));
    expect(h.trick[1]!.down).toBe(true);
    play(h, 2, c(0, 9));
    play(h, 3, c(0, 10));
    const r = resolve(h);
    expect(r).toMatchObject({ winner: 2, cut: false, revealed: false, hidden: 1, points: 30 });
    expect(h.open).toBe(false);

    // Now cut with the trump card.
    h.turn = 0;
    h.leader = 0;
    play(h, 0, c(0, 8));
    play(h, 1, c(1, 11));
    play(h, 2, c(3, 8));
    play(h, 3, c(3, 9));
    const r2 = resolve(h);
    expect(r2).toMatchObject({ winner: 1, cut: true, revealed: true });
    expect(h.open).toBe(true);
  });

  it('returns the trump card to hand when someone else cuts', () => {
    const h = setup(
      [[c(0, 7)], [c(0, 8)], [c(2, 9)], [c(0, 10)]],
      2,
      c(2, 7),
    );
    play(h, 0, c(0, 7));
    play(h, 1, c(0, 8));
    play(h, 2, c(2, 9)); // seat 2 can't follow, happens to be a trump
    play(h, 3, c(0, 10));
    const r = resolve(h);
    expect(r.cut).toBe(true);
    expect(r.winner).toBe(2);
    expect(h.indicator).toBeNull();
    expect(h.hands[1]).toEqual([c(2, 7)]);
  });

  it('stops the trumper leading trumps to the first closed trick', () => {
    const h = setup([[c(0, 7)], [c(1, 9), c(0, 8)], [c(0, 9)], [c(0, 10)]], 1, c(1, 11));
    h.turn = 1;
    h.leader = 1;
    expect(legal(h, 1)).toEqual([c(0, 8)]);
  });

  it('reveals trumps after the first trick on a 250 bid', () => {
    const h = setup([[c(0, 7), c(2, 8)], [c(0, 8), c(2, 7)], [c(0, 9), c(2, 9)], [c(0, 10), c(2, 10)]], 1, c(1, 11), 250);
    play(h, 0, c(0, 7));
    play(h, 1, c(0, 8));
    play(h, 2, c(0, 9));
    play(h, 3, c(0, 10));
    expect(resolve(h).revealed).toBe(true);
    expect(h.hands[1]).toContainEqual(c(1, 11));
  });

  it('pays stones by the bid table, with one more for all eight tricks', () => {
    expect(stakes(180)).toEqual({ win: 1, lose: 2 });
    expect(stakes(230)).toEqual({ win: 2, lose: 3 });
    expect(stakes(260)).toEqual({ win: 3, lose: 4 });
    const rng = createRng(5);
    const m = createMatch(rng, 'normal');
    const h = m.hand;
    h.stage = 'done';
    h.trumper = 1;
    h.bid = 200;
    h.points = [100, 204];
    h.tricks = [3, 5];
    expect(handResult(h)).toMatchObject({ made: true, payer: 0, stones: 2 });
    h.points = [120, 184];
    expect(handResult(h)).toMatchObject({ made: false, payer: 1, stones: 3 });
    h.points = [0, 304];
    h.tricks = [0, 8];
    expect(handResult(h)).toMatchObject({ made: true, caps: true, stones: 3 });
    finishHand(m, rng);
    expect(m.stones).toEqual([STONES - 3, STONES]);
  });

  it('spoils the hand when the opponents hold no trumps', () => {
    const h = startHand(3, createRng(6));
    call(h, 0, 160);
    for (let k = 0; k < 3; k++) call(h, h.turn, 0);
    layIndicator(h, h.hands[0]![0]!);
    const t = h.trump as Suit;
    // Move every trump out of the opponents' hands into seat 2's.
    for (const q of [1, 3]) {
      const mine = h.hands[q]!.filter((x) => x.suit === t);
      const theirs = h.hands[2]!.filter((x) => x.suit !== t).slice(0, mine.length);
      h.hands[q] = h.hands[q]!.filter((x) => x.suit !== t).concat(theirs);
      h.hands[2] = h.hands[2]!.filter((x) => !theirs.includes(x)).concat(mine);
    }
    for (let k = 0; k < 4; k++) call(h, h.turn, 0);
    expect(h.stage).toBe('spoilt');
  });

  it('plays legal cards and accounts for all 304 points, at every level', () => {
    for (const level of ['easy', 'normal', 'hard'] as Difficulty[]) {
      const rng = createRng(level.length * 31);
      let played = 0;
      for (let k = 0; k < 80; k++) {
        const h = startHand(k % 4, rng);
        if (!playOut(h, level, rng)) continue;
        played++;
        expect(h.points[0] + h.points[1]).toBe(304);
        expect(h.tricks[0] + h.tricks[1]).toBe(8);
        expect(h.indicator).toBeNull();
      }
      expect(played).toBeGreaterThan(40);
    }
  });

  it('plays a match until a team runs out of stones', () => {
    const rng = createRng(7);
    const m = createMatch(rng, 'hard');
    let guard = 0;
    while (!m.over && guard++ < 500) {
      playOut(m.hand, 'hard', rng);
      finishHand(m, rng);
    }
    expect(m.over).toBe(true);
    expect(Math.min(...m.stones)).toBe(0);
    expect(matchScore(m)).toBe(m.stones[0] * 10 + (m.stones[0] > 0 ? 50 : 0));
  });

  it('hard players outscore easy ones', () => {
    const rng = createRng(8);
    let hardPts = 0;
    let n = 0;
    for (let k = 0; k < 300; k++) {
      const h = startHand(k % 4, rng);
      const lv = (p: number): Difficulty => (p % 2 === 0 ? 'hard' : 'easy');
      while (h.stage === 'bid4' || h.stage === 'bid8' || h.stage === 'indicator') {
        if (h.stage === 'indicator') layIndicator(h, chooseIndicator(h));
        else call(h, h.turn, chooseCall(h, h.turn, lv(h.turn), rng));
      }
      if (h.stage !== 'play') continue;
      while (h.stage === 'play') {
        const p = h.turn;
        if (play(h, p, chooseCard(h, p, lv(p), rng))) resolve(h);
      }
      hardPts += h.points[0];
      n++;
    }
    expect(hardPts / n).toBeGreaterThan(160);
  });
});
