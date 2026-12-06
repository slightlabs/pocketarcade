import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  CLUBS,
  HEARTS,
  QUEEN_ID,
  SPADES,
  cpuPass,
  cpuPlay,
  dealHands,
  finalScore,
  finishTrick,
  gameOver,
  handPoints,
  legalPlays,
  passDir,
  passTarget,
  playCard,
  trickWinner,
  type Card,
  type TrickState,
} from './logic';

const c = (suit: number, rank: number): Card => ({ suit, rank, id: suit * 13 + rank - 1 });
const state = (hands: Card[][], extra: Partial<TrickState> = {}): TrickState => ({ hands, trick: [], heartsBroken: false, tricks: 1, taken: [[], [], [], []], ...extra });

describe('hearts', () => {
  it('deals 13 each and cycles passing', () => {
    const hands = dealHands(createRng(1));
    expect(hands.map((h) => h.length)).toEqual([13, 13, 13, 13]);
    expect(new Set(hands.flat().map((x) => x.id)).size).toBe(52);
    expect([0, 1, 2, 3, 4].map(passDir)).toEqual(['left', 'right', 'across', 'none', 'left']);
    expect(passTarget(0, 'left')).toBe(1);
    expect(passTarget(0, 'right')).toBe(3);
    expect(passTarget(1, 'across')).toBe(3);
    expect(QUEEN_ID).toBe(c(SPADES, 12).id);
  });

  it('enforces the 2♣ lead, following suit and the first-trick rule', () => {
    const s = state([[c(CLUBS, 2), c(CLUBS, 9), c(HEARTS, 4)], [c(HEARTS, 5), c(SPADES, 12), c(2, 3)], [], []], { tricks: 0 });
    expect(legalPlays(s, 0)).toEqual([c(CLUBS, 2)]);
    playCard(s, 0, c(CLUBS, 2));
    // West has no clubs: on the first trick only the clean diamond is allowed.
    expect(legalPlays(s, 1)).toEqual([c(2, 3)]);
  });

  it("doesn't let hearts lead until broken", () => {
    const s = state([[c(HEARTS, 4), c(CLUBS, 9)], [], [], []]);
    expect(legalPlays(s, 0)).toEqual([c(CLUBS, 9)]);
    s.heartsBroken = true;
    expect(legalPlays(s, 0)).toHaveLength(2);
    const only = state([[c(HEARTS, 4), c(HEARTS, 9)], [], [], []]);
    expect(legalPlays(only, 0)).toHaveLength(2);
  });

  it('gives the trick to the highest card of the led suit', () => {
    expect(
      trickWinner([
        { seat: 2, card: c(CLUBS, 10) },
        { seat: 3, card: c(HEARTS, 1) },
        { seat: 0, card: c(CLUBS, 1) },
        { seat: 1, card: c(CLUBS, 13) },
      ]),
    ).toBe(0);
    const s = state([[], [], [], []], {
      trick: [
        { seat: 1, card: c(SPADES, 5) },
        { seat: 2, card: c(SPADES, 12) },
        { seat: 3, card: c(HEARTS, 2) },
        { seat: 0, card: c(SPADES, 3) },
      ],
    });
    expect(finishTrick(s)).toBe(2);
    expect(handPoints(s.taken).points).toEqual([0, 0, 14, 0]);
  });

  it('scores shooting the moon', () => {
    const all = [...Array.from({ length: 13 }, (_, k) => c(HEARTS, k + 1)), c(SPADES, 12)];
    expect(handPoints([[], all, [], []])).toEqual({ points: [26, 0, 26, 26], moon: 1 });
  });

  it('passes the dangerous cards', () => {
    const hand = [c(SPADES, 12), c(SPADES, 1), c(HEARTS, 1), c(CLUBS, 2), c(CLUBS, 3), c(2, 4), c(2, 5), c(2, 6), c(HEARTS, 2), c(CLUBS, 4), c(CLUBS, 5), c(2, 7), c(SPADES, 2)];
    const pass = cpuPass(hand, 'normal', createRng(1));
    expect(pass.map((x) => x.id).sort()).toEqual([c(SPADES, 12), c(SPADES, 1), c(HEARTS, 1)].map((x) => x.id).sort());
  });

  it('ducks under the winning card and dumps the queen when void', () => {
    const seen = { played: new Set<number>() };
    const duck = state([[], [], [c(2, 3), c(2, 9), c(2, 13)], []], {
      trick: [
        { seat: 0, card: c(2, 10) },
        { seat: 1, card: c(2, 4) },
      ],
    });
    expect(cpuPlay(duck, 2, 'normal', createRng(1), seen)).toEqual(c(2, 9));
    const dump = state([[], [], [c(SPADES, 12), c(HEARTS, 9), c(SPADES, 3)], []], { trick: [{ seat: 0, card: c(CLUBS, 10) }] });
    expect(cpuPlay(dump, 2, 'normal', createRng(1), seen)).toEqual(c(SPADES, 12));
  });

  it('only plays legal cards at every level', () => {
    const rng = createRng(7);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const s: TrickState = { hands: dealHands(rng), trick: [], heartsBroken: false, tricks: 0, taken: [[], [], [], []] };
      const seen = { played: new Set<number>() };
      let seat = s.hands.findIndex((h) => h.some((x) => x.suit === CLUBS && x.rank === 2));
      for (let t = 0; t < 13; t++) {
        for (let k = 0; k < 4; k++) {
          const card = cpuPlay(s, seat, level, rng, seen);
          expect(legalPlays(s, seat).map((x) => x.id)).toContain(card.id);
          playCard(s, seat, card);
          seen.played.add(card.id);
          seat = (seat + 1) % 4;
        }
        seat = finishTrick(s);
      }
      const { points } = handPoints(s.taken);
      expect(points.reduce((a, b) => a + b, 0) % 26).toBe(0);
    }
  });

  it('ends at the target and scores the result', () => {
    expect(gameOver([49, 10, 20, 30])).toBe(false);
    expect(gameOver([12, 50, 20, 30])).toBe(true);
    expect(finalScore([12, 50, 20, 30])).toBe(118 + 100);
    expect(finalScore([60, 10, 20, 30])).toBe(70);
  });
});
