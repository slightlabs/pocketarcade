import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { chooseMove, deal, draw, ends, fullSet, handPips, movesFor, pass, play, result, type Round, type Tile } from './logic';

const round = (h0: Tile[], h1: Tile[], line: [number, number][] = [], boneyard: Tile[] = []): Round => ({
  hands: [h0, h1],
  boneyard,
  line: line.map(([a, b]) => ({ a, b })),
  turn: 0,
  passes: 0,
  lacking: [new Set(), new Set()],
  mustLead: null,
});

describe('dominoes', () => {
  it('uses a 28-tile double-six set and deals seven each', () => {
    expect(fullSet()).toHaveLength(28);
    const r = deal(createRng(3), null);
    expect(r.hands[0]).toHaveLength(7);
    expect(r.hands[1]).toHaveLength(7);
    expect(r.boneyard).toHaveLength(14);
    // Round one: the leader must open with their best tile.
    expect(movesFor(r)).toHaveLength(1);
    expect(r.hands[r.turn]).toContainEqual(r.mustLead);
  });

  it('matches open ends and orients tiles', () => {
    const r = round(
      [
        [3, 5],
        [5, 6],
        [1, 1],
      ],
      [],
      [
        [3, 4],
        [4, 5],
      ],
    );
    // Ends 3 and 5: [3,5] fits both, [5,6] fits the right only.
    expect(movesFor(r).map((m) => `${m.tile.join('')}${m.end}`)).toEqual(['35L', '35R', '56R']);
    play(r, { tile: [5, 6], end: 'R' });
    expect(ends(r)).toEqual([3, 6]);
    expect(r.line[r.line.length - 1]).toEqual({ a: 5, b: 6 });
    r.turn = 0;
    play(r, { tile: [3, 5], end: 'L' });
    expect(r.line[0]).toEqual({ a: 5, b: 3 });
    expect(ends(r)).toEqual([5, 6]);
  });

  it('lists a tile once when both ends show the same number', () => {
    const r = round([[2, 6]], [], [[2, 2]]);
    expect(movesFor(r)).toHaveLength(1);
  });

  it('draws when stuck, remembers what a player lacks, and passes when the boneyard is empty', () => {
    const r = round([[0, 0]], [[6, 6]], [[3, 4]], [[1, 2]]);
    expect(movesFor(r)).toEqual([]);
    expect(draw(r)).toEqual([1, 2]);
    expect(r.lacking[0].has(3) && r.lacking[0].has(4)).toBe(true);
    expect(draw(r)).toBeNull();
    pass(r);
    expect(r.turn).toBe(1);
    pass(r);
    // Blocked: player 0 holds 3 pips vs 12, scoring 12.
    expect(result(r)).toEqual({ over: true, winner: 0, points: 12, blocked: true });
  });

  it('scores the other hand when a player goes out', () => {
    const r = round(
      [[4, 6]],
      [
        [1, 2],
        [5, 5],
      ],
      [[6, 3]],
    );
    play(r, { tile: [4, 6], end: 'L' });
    expect(result(r)).toEqual({ over: true, winner: 0, points: 13, blocked: false });
  });

  it('the computer dumps heavy tiles and plays out to win', () => {
    const r = round(
      [
        [6, 6],
        [6, 1],
      ],
      [],
      [[6, 2]],
    );
    expect(chooseMove(r, 'normal', createRng(1)).tile).toEqual([6, 6]);
    const out = round([[2, 0]], [], [[2, 5]]);
    expect(chooseMove(out, 'hard', createRng(1)).tile).toEqual([2, 0]);
  });

  it('self-play rounds always finish with every tile accounted for', () => {
    const rng = createRng(11);
    for (let g = 0; g < 30; g++) {
      const r = deal(rng, g ? (g % 2 as 0 | 1) : null);
      for (let step = 0; step < 200 && !result(r).over; step++) {
        const moves = movesFor(r);
        if (moves.length) play(r, chooseMove(r, step % 2 ? 'hard' : 'easy', rng));
        else if (!draw(r)) pass(r);
      }
      expect(result(r).over).toBe(true);
      expect(r.hands[0].length + r.hands[1].length + r.boneyard.length + r.line.length).toBe(28);
      expect(handPips(r.hands[0]) + handPips(r.hands[1])).toBeGreaterThanOrEqual(0);
    }
  });
});
