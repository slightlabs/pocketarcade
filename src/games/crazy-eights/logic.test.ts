import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { canPlay, cardPoints, cpuChoose, deal, draw, finalScore, gameOver, pass, play, playable, roundPoints, top, winner, type Card, type EightsState } from './logic';

let id = 500;
const c = (suit: number, rank: number): Card => ({ suit, rank, id: id++ });
const st = (hands: Card[][], topCard: Card, extra: Partial<EightsState> = {}): EightsState => ({ hands, stock: [], discard: [topCard], suit: topCard.suit, turn: 0, ...extra });

describe('crazy eights', () => {
  it('deals five each and never starts on an 8', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = deal(createRng(seed));
      expect(s.hands.map((h) => h.length)).toEqual([5, 5, 5]);
      expect(top(s).rank).not.toBe(8);
      expect(s.stock.length + s.discard.length + 15).toBe(52);
    }
  });

  it('matches suit or rank; eights are wild and name the suit', () => {
    const s = st([[c(1, 5), c(0, 9), c(3, 8), c(2, 2)], [], []], c(1, 9));
    expect(playable(s, 0).map((x) => [x.suit, x.rank])).toEqual([
      [1, 5],
      [0, 9],
      [3, 8],
    ]);
    const eight = s.hands[0]![2]!;
    expect(play(s, 0, eight, 2)).toBe(true);
    expect(s.suit).toBe(2);
    expect(s.turn).toBe(1);
    expect(canPlay(s, c(2, 13))).toBe(true);
    expect(canPlay(s, c(3, 13))).toBe(false);
    // Not your turn.
    expect(play(s, 0, s.hands[0]![0]!)).toBe(false);
  });

  it('reshuffles the discards when the stock runs out', () => {
    const s = st([[], [], []], c(0, 3), { discard: [c(1, 4), c(2, 6), c(0, 3)] });
    const d = draw(s, createRng(1));
    expect(d).not.toBeNull();
    expect(s.discard).toHaveLength(1);
    expect(top(s).rank).toBe(3);
    expect(s.stock).toHaveLength(1);
    draw(s, createRng(1));
    expect(draw(s, createRng(1))).toBeNull();
    pass(s);
    expect(s.turn).toBe(1);
  });

  it('scores the cards left in the other hands', () => {
    expect([8, 13, 1, 7].map((r) => cardPoints(c(0, r)))).toEqual([50, 10, 1, 7]);
    const s = st([[], [c(0, 8), c(1, 3)], [c(2, 12)]], c(0, 2));
    expect(winner(s)).toBe(0);
    expect(roundPoints(s, 0)).toBe(63);
  });

  it('computer players save eights and pick their best suit', () => {
    const s = st([[], [c(1, 4), c(3, 8), c(1, 11), c(1, 2), c(0, 4)], [c(0, 1), c(0, 2)]], c(1, 9), { turn: 1 });
    const pickN = cpuChoose(s, 1, 'normal', createRng(1));
    expect(pickN).not.toBe('draw');
    if (pickN !== 'draw') {
      expect(pickN.card.rank).not.toBe(8);
      expect(pickN.card.suit).toBe(1);
      expect(pickN.card.rank).toBe(11);
    }
    const onlyEight = st([[], [c(3, 8), c(2, 5), c(2, 6)], []], c(1, 9), { turn: 1 });
    const e = cpuChoose(onlyEight, 1, 'normal', createRng(1));
    expect(e !== 'draw' && e.card.rank === 8 && e.suit === 2).toBe(true);
    expect(cpuChoose(st([[], [c(2, 5)], []], c(1, 9), { turn: 1 }), 1, 'hard', createRng(1))).toBe('draw');
  });

  it('plays whole rounds legally at every level', () => {
    const rng = createRng(11);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const s = deal(rng);
      let guard = 0;
      while (winner(s) < 0 && guard++ < 500) {
        const seat = s.turn;
        const choice = cpuChoose(s, seat, level, rng);
        if (choice === 'draw') {
          if (!draw(s, rng)) pass(s);
          continue;
        }
        expect(canPlay(s, choice.card)).toBe(true);
        expect(play(s, seat, choice.card, choice.suit)).toBe(true);
      }
      expect(winner(s)).toBeGreaterThanOrEqual(0);
    }
  });

  it('ends at 100 and scores the result', () => {
    expect(gameOver([90, 99, 0])).toBe(false);
    expect(gameOver([100, 20, 0])).toBe(true);
    expect(finalScore([120, 30, 40])).toBe(220);
    expect(finalScore([30, 120, 40])).toBe(30);
  });
});
