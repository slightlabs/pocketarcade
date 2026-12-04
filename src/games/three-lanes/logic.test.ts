import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { cpuChoice, createLanes, LANE_CAP, matchScore, newHand, nextHand, openLanes, playRound, scoreLanes, total, type Lane, type LanesState } from './logic';

const lane = (value: number, you: number[], cpu: number[], low = false): Lane => ({ value, low, you, cpu });

/** You play a random legal card and lane. */
function randomMove(s: LanesState, rng: () => number) {
  const h = s.hand;
  const card = h.yourCards[Math.floor(rng() * h.yourCards.length)]!;
  const open = openLanes(h, 'you');
  return { card, lane: open[Math.floor(rng() * open.length)]! };
}

function playMatch(s: LanesState, rng: () => number, you = randomMove) {
  while (!s.done) {
    if (s.handOver) nextHand(s, rng);
    const cpu = cpuChoice(s, rng);
    const m = you(s, rng);
    expect(playRound(s, m.card, m.lane, cpu)).toBe(true);
  }
  return s;
}

describe('Three Lanes', () => {
  it('every hand is worth 10 lane points', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const h = newHand(createRng(seed), 2);
      expect(total(h.lanes.map((l) => l.value))).toBe(10);
      expect(h.lanes.filter((l) => l.low).length).toBeLessThanOrEqual(1);
    }
    expect(newHand(createRng(1), 1).lanes.some((l) => l.low)).toBe(false);
  });

  it('higher totals win lanes, lower totals win low lanes, ties score nothing', () => {
    expect(scoreLanes([lane(5, [9], [3]), lane(3, [1], [8]), lane(2, [4], [4])])).toEqual({ you: 5, cpu: 3 });
    expect(scoreLanes([lane(5, [9], [3], true)])).toEqual({ you: 0, cpu: 5 });
  });

  it('each card is used once, and a lane holds at most four of your cards', () => {
    const s = createLanes(createRng(2));
    for (const card of [1, 2, 3, 4]) expect(playRound(s, card, 0, { card, lane: 1 })).toBe(true);
    expect(playRound(s, 5, 0, { card: 5, lane: 1 })).toBe(false);
    expect(playRound(s, 1, 1, { card: 5, lane: 1 })).toBe(false);
    expect(openLanes(s.hand, 'you')).toEqual([1, 2]);
    expect(s.hand.lanes[0]!.you).toHaveLength(LANE_CAP);
  });

  it('a match is three hands of nine rounds', () => {
    const rng = createRng(3);
    const s = playMatch(createLanes(rng, 'easy'), rng);
    expect(s.done).toBe(true);
    expect(s.handNo).toBe(3);
    expect(s.you.points + s.cpu.points).toBeLessThanOrEqual(30);
    expect(matchScore(s)).toBe(s.you.points * 50 + s.you.hands * 300);
  });

  it('the computer never breaks the rules and beats a random player', () => {
    let cpuAhead = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const rng = createRng(seed);
      const s = playMatch(createLanes(rng, 'normal'), rng);
      if (s.cpu.points > s.you.points) cpuAhead++;
    }
    expect(cpuAhead).toBeGreaterThanOrEqual(6);
  }, 20_000); // simulates many full games; slow when the whole suite runs in parallel
});
