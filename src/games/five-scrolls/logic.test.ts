import { describe, expect, it } from 'vitest';
import { create, GATES, LEVELS, LIMIT, moves, play, result, SCROLLS, targets, think } from './logic';
import { STRINGS } from './strings';

describe('five scrolls', () => {
  it('names every level and scroll, and no two scrolls are alike', () => {
    for (const s of Object.values(STRINGS)) {
      expect(new Set(s.names).size).toBe(LEVELS.length);
      expect(new Set(s.scrolls).size).toBe(SCROLLS.length);
    }
    expect(new Set(SCROLLS.map((c) => JSON.stringify([...c].sort()))).size).toBe(SCROLLS.length);
    // Every scroll can move forward, so nobody is stuck with two useless ones.
    for (const c of SCROLLS) expect(c.some(([, dy]) => dy > 0)).toBe(true);
  });
  it('shares no step pattern with the cards of the board game Onitama', () => {
    const theirs: [number, number][][] = [
      [[0, 2], [0, -1]], [[-2, 1], [2, 1], [-1, -1], [1, -1]], [[-2, 0], [-1, 1], [1, -1]], [[2, 0], [1, 1], [-1, -1]],
      [[-2, 0], [0, 1], [2, 0]], [[-1, 0], [1, 0], [-1, 1], [1, 1]], [[-1, 0], [-1, 1], [1, 0], [1, -1]], [[-1, 0], [-1, -1], [1, 0], [1, 1]],
      [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [0, -1]], [[-1, 0], [0, 1], [0, -1]], [[1, 0], [0, 1], [0, -1]],
      [[0, 1], [-1, -1], [1, -1]], [[-1, 0], [1, 0], [0, 1]], [[-1, 1], [-1, -1], [1, 0]], [[1, 1], [1, -1], [-1, 0]],
      [[-2, 1], [2, 1], [0, -1]],
    ];
    const key = (c: [number, number][]) => c.map(String).sort().join(' ');
    const known = new Set(theirs.map(key));
    expect(SCROLLS.filter((c) => known.has(key(c)))).toEqual([]);
  });
  it.each(LEVELS.map((lv, i) => [i + 1, lv] as const))('rival %i can be beaten', (n, lv) => {
    let won = 0;
    for (let k = 1; k <= 8; k++) {
      const s = create(n - 1, k);
      while (!result(s)) expect(play(s, s.turn ? think(s, lv.depth, lv.slip) : think(s, 4))).toBe(true);
      expect(s.ply).toBeLessThanOrEqual(LIMIT);
      won += result(s)!.won ? 1 : 0;
    }
    expect(won).toBeGreaterThanOrEqual(2);
  }, 120_000);
  it('hands a used scroll on and takes the spare', () => {
    const s = create(0, 1);
    const m = moves(s)[0]!;
    const spare = s.spare;
    expect(play(s, m)).toBe(true);
    expect(s.spare).toBe(m.card);
    expect(s.hands[0]).toContain(spare);
    expect(s.turn).toBe(1);
    expect(play(s, m)).toBe(false);
  });
  it('turns scrolls round for the rival and blocks pillars and friends', () => {
    const s = create(2, 1);
    s.board.fill(0);
    s.board[17] = 1;
    s.board[7] = -1;
    expect(targets(s, 17, 4).sort((a, b) => a - b)).toEqual([12, 16, 18, 22]);
    s.board[12] = 9;
    expect(targets(s, 17, 4)).not.toContain(12);
    s.turn = 1;
    expect(targets(s, 7, 4).sort((a, b) => a - b)).toEqual([2, 6, 8]);
  });
  it('is won at the far gate or by taking the master', () => {
    for (const [from, to] of [[7, GATES[1]!], [12, 7]] as const) {
      const s = create(0, 1);
      s.board.fill(0);
      s.board[from] = 2;
      s.board[to === 7 ? 7 : 24] = -2;
      s.hands[0] = [4, 5];
      expect(play(s, { card: 4, from, to })).toBe(true);
      expect(result(s)!.won).toBe(true);
    }
  });
  it('lets you hand over a scroll only when no move is left', () => {
    const s = create(0, 1);
    expect(play(s, { card: s.hands[0][0]!, from: -1, to: -1 })).toBe(false);
    s.board.fill(9);
    s.board[22] = 2;
    expect(moves(s)).toHaveLength(0);
    expect(play(s, { card: s.hands[0][0]!, from: -1, to: -1 })).toBe(true);
  });
});
