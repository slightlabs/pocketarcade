import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  beats,
  chooseCard,
  chooseTrump,
  collect,
  createMatch,
  finishHand,
  handOver,
  handResult,
  isLegal,
  legal,
  matchScore,
  newDeck,
  play,
  setTrump,
  startHand,
  TARGET,
  winning,
  type Card,
  type Hand,
  type Suit,
} from './logic';
import type { Difficulty } from '../shared/difficulty';

const c = (suit: Suit, rank: number): Card => ({ suit, rank });

/** Play a whole hand with computer players in every seat. */
function playOut(h: Hand, level: Difficulty, rng: () => number): void {
  setTrump(h, chooseTrump(h.hands[h.caller]!, level, rng));
  while (!handOver(h)) {
    const p = h.turn;
    const card = chooseCard(h, p, level, rng);
    expect(isLegal(h, p, card)).toBe(true);
    if (play(h, p, card)) collect(h);
  }
}

describe('omi', () => {
  it('uses a 32-card deck, 7 to Ace', () => {
    const d = newDeck();
    expect(d).toHaveLength(32);
    expect(new Set(d.map((x) => `${x.suit}:${x.rank}`)).size).toBe(32);
    expect(Math.min(...d.map((x) => x.rank))).toBe(7);
  });

  it('deals four first, then four more once trumps are named', () => {
    const h = startHand(2, createRng(1));
    expect(h.caller).toBe(3);
    expect(h.turn).toBe(3);
    h.hands.forEach((x) => expect(x).toHaveLength(4));
    setTrump(h, 1);
    h.hands.forEach((x) => expect(x).toHaveLength(8));
    expect(new Set(h.hands.flat().map((x) => `${x.suit}:${x.rank}`)).size).toBe(32);
  });

  it('ranks trumps over the suit led over everything else', () => {
    expect(beats(c(0, 14), c(0, 13), 0, 1)).toBe(true);
    expect(beats(c(1, 7), c(0, 14), 0, 1)).toBe(true);
    expect(beats(c(2, 14), c(0, 7), 0, 1)).toBe(false);
    expect(winning([{ p: 0, c: c(0, 10) }, { p: 1, c: c(2, 14) }, { p: 2, c: c(0, 12) }, { p: 3, c: c(3, 7) }], 3).p).toBe(3);
    expect(winning([{ p: 0, c: c(0, 10) }, { p: 1, c: c(2, 14) }, { p: 2, c: c(0, 12) }, { p: 3, c: c(1, 7) }], 3).p).toBe(2);
  });

  it('makes you follow suit when you can', () => {
    const h = startHand(3, createRng(2)); // you call and lead
    setTrump(h, 0);
    h.hands[0] = [c(0, 7), c(1, 9)];
    h.hands[1] = [c(1, 14), c(2, 8)];
    play(h, 0, c(1, 9));
    expect(legal(h, 1)).toEqual([c(1, 14)]);
    expect(() => play(h, 1, c(2, 8))).toThrow();
    h.hands[1] = [c(2, 8), c(3, 8)];
    expect(legal(h, 1)).toHaveLength(2);
    play(h, 1, c(2, 8));
    expect(h.voids[1]![1]).toBe(true);
  });

  it('scores 1 for the callers, 2 for beating them, 3 for kapothi, and carries ties', () => {
    const rng = createRng(4);
    const m = createMatch(rng, 'normal');
    const caller = m.hand.caller % 2;
    m.hand.tricks = caller === 0 ? [5, 3] : [3, 5];
    expect(handResult(m.hand)).toMatchObject({ winner: caller, points: 1, beatCaller: false });
    m.hand.tricks = caller === 0 ? [3, 5] : [5, 3];
    expect(handResult(m.hand)).toMatchObject({ winner: 1 - caller, points: 2, beatCaller: true });
    m.hand.tricks = [8, 0];
    expect(handResult(m.hand)).toMatchObject({ winner: 0, points: 3, kapothi: true });

    m.hand.tricks = [4, 4];
    const dealer = m.hand.dealer;
    const tie = finishHand(m, rng);
    expect(tie.winner).toBe(-1);
    expect(m.points).toEqual([0, 0]);
    expect(m.carry).toBe(1);
    expect(m.hand.dealer).toBe(dealer); // same dealer after a tie

    const caller2 = m.hand.caller % 2;
    m.hand.tricks = caller2 === 0 ? [6, 2] : [2, 6]; // callers win: 1 + 1 carried
    const r = finishHand(m, rng);
    expect(r.carried).toBe(1);
    expect(m.points[caller2]).toBe(2);
    expect(m.carry).toBe(0);
    expect(m.hand.dealer).toBe((dealer + 1) % 4);
  });

  it('ends the match at ten and scores it', () => {
    const rng = createRng(5);
    const m = createMatch(rng, 'normal');
    m.points = [TARGET - 1, 3];
    m.hand.tricks = [8, 0];
    finishHand(m, rng);
    expect(m.over).toBe(true);
    expect(matchScore(m)).toBe((TARGET + 2) * 10 + 50);
  });

  it('calls trumps on its longest, strongest suit', () => {
    const rng = createRng(6);
    expect(chooseTrump([c(0, 7), c(0, 8), c(2, 14), c(1, 13)], 'normal', rng)).toBe(0);
    expect(chooseTrump([c(3, 14), c(3, 12), c(1, 7), c(1, 8)], 'normal', rng)).toBe(3);
  });

  it('plays low under a partner who is sure to win, and wins cheaply otherwise', () => {
    const h = startHand(0, createRng(7)); // seat 1 calls and leads
    setTrump(h, 3);
    h.hands[1] = [c(0, 9)];
    h.hands[2] = [c(0, 14), c(1, 8)];
    h.hands[3] = [c(0, 13), c(0, 7), c(0, 12)];
    h.hands[0] = [c(0, 8), c(2, 8)];
    play(h, 1, c(0, 9));
    play(h, 2, c(0, 14)); // partner of seat 0 plays the ace
    expect(chooseCard(h, 3, 'normal', createRng(1))).toEqual(c(0, 7)); // can't beat it: lowest
    play(h, 3, c(0, 7));
    expect(chooseCard(h, 0, 'normal', createRng(1))).toEqual(c(0, 8));

    const k = startHand(0, createRng(8));
    setTrump(k, 3);
    k.hands[1] = [c(0, 9)];
    k.hands[2] = [c(0, 10)];
    k.hands[3] = [c(0, 7)];
    k.hands[0] = [c(0, 14), c(0, 12), c(3, 7)];
    play(k, 1, c(0, 9));
    play(k, 2, c(0, 10));
    play(k, 3, c(0, 7));
    expect(chooseCard(k, 0, 'normal', createRng(1))).toEqual(c(0, 12)); // last to play: cheapest winner
  });

  it('trumps in when void and the opponents are winning', () => {
    const h = startHand(0, createRng(9));
    setTrump(h, 3);
    h.hands[1] = [c(0, 14)];
    h.hands[2] = [c(3, 8), c(3, 12), c(1, 7)];
    play(h, 1, c(0, 14));
    expect(chooseCard(h, 2, 'normal', createRng(1))).toEqual(c(3, 8));
  });

  it('always plays legal cards and every hand adds up to eight tricks', () => {
    for (const level of ['easy', 'normal', 'hard'] as Difficulty[]) {
      const rng = createRng(level.length * 101);
      for (let k = 0; k < 60; k++) {
        const h = startHand(k % 4, rng);
        playOut(h, level, rng);
        expect(h.tricks[0] + h.tricks[1]).toBe(8);
        expect(h.hands.every((x) => x.length === 0)).toBe(true);
      }
    }
  });

  it('plays a full match to a winner', () => {
    const rng = createRng(11);
    const m = createMatch(rng, 'hard');
    let guard = 0;
    while (!m.over && guard++ < 200) {
      playOut(m.hand, 'hard', rng);
      finishHand(m, rng);
    }
    expect(m.over).toBe(true);
    expect(Math.max(...m.points)).toBeGreaterThanOrEqual(TARGET);
  });

  it('hard players beat easy ones over many hands', () => {
    const rng = createRng(12);
    let hardTricks = 0;
    for (let k = 0; k < 300; k++) {
      const h = startHand(k % 4, rng);
      const lv = (p: number): Difficulty => (p % 2 === 0 ? 'hard' : 'easy');
      setTrump(h, chooseTrump(h.hands[h.caller]!, lv(h.caller), rng));
      while (!handOver(h)) {
        const p = h.turn;
        if (play(h, p, chooseCard(h, p, lv(p), rng))) collect(h);
      }
      hardTricks += h.tricks[0];
    }
    expect(hardTricks / 300).toBeGreaterThan(4.3);
  });
});
