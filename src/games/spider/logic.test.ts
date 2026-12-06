import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bestMove, canDeal, canMove, deal, dealRow, isStuck, move, movable, undo, type SCard, type SpiderState } from './logic';

const c = (suit: number, rank: number, up = true, id = suit * 100 + rank): SCard => ({ suit, rank, up, id });
const blank = (): SpiderState => ({ tab: Array.from({ length: 10 }, () => []), stock: [], done: [], moves: 0, score: 500, history: [], won: false });

describe('spider', () => {
  it('deals 54 cards and keeps 50 in stock', () => {
    for (const suits of [1, 2, 4] as const) {
      const s = deal(createRng(1), suits);
      expect(s.tab.map((col) => col.length)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
      expect(s.stock).toHaveLength(50);
      expect(s.tab.every((col) => col.at(-1)!.up && col.slice(0, -1).every((x) => !x.up))).toBe(true);
      const all = [...s.tab.flat(), ...s.stock];
      expect(new Set(all.map((x) => x.id)).size).toBe(104);
      expect(new Set(all.map((x) => x.suit)).size).toBe(suits);
    }
  });

  it('moves only same-suit descending runs', () => {
    const col = [c(0, 9, false), c(0, 8), c(0, 7), c(1, 6)];
    expect(movable(col, 3)).toBe(true);
    expect(movable(col, 2)).toBe(false);
    expect(movable(col, 0)).toBe(false);
    col[3] = c(0, 6);
    expect(movable(col, 1)).toBe(true);
  });

  it('places runs on one rank higher of any suit, or an empty column', () => {
    const s = blank();
    s.tab[0] = [c(0, 5, false), c(0, 8), c(0, 7)];
    s.tab[1] = [c(1, 9)];
    s.tab[2] = [c(0, 4)];
    expect(canMove(s, 0, 1, 1)).toBe(true);
    expect(canMove(s, 0, 1, 2)).toBe(false);
    expect(canMove(s, 0, 1, 3)).toBe(true);
    expect(move(s, 0, 1, 1)).toBe(true);
    expect(s.tab[1]!.map((x) => x.rank)).toEqual([9, 8, 7]);
    // The card left behind turns face up.
    expect(s.tab[0]![0]!.up).toBe(true);
    expect(s.score).toBe(499);
    expect(undo(s)).toBe(true);
    expect(s.tab[0]).toHaveLength(3);
    expect(s.score).toBe(499);
    expect(s.moves).toBe(2);
  });

  it('collects a finished run and wins after eight', () => {
    const s = blank();
    s.done = [0, 0, 0, 0, 0, 0, 0];
    s.tab[0] = [c(2, 3, false), ...Array.from({ length: 12 }, (_, k) => c(0, 13 - k))];
    s.tab[1] = [c(0, 1)];
    expect(move(s, 1, 0, 0)).toBe(true);
    expect(s.done).toHaveLength(8);
    expect(s.tab[0]!.map((x) => x.rank)).toEqual([3]);
    expect(s.tab[0]![0]!.up).toBe(true);
    expect(s.score).toBe(599);
    expect(s.won).toBe(true);
  });

  it('deals a row only when no column is empty', () => {
    const s = deal(createRng(3), 1);
    expect(canDeal(s)).toBe(true);
    expect(dealRow(s)).toBe(true);
    expect(s.stock).toHaveLength(40);
    expect(s.tab.every((col) => col.at(-1)!.up)).toBe(true);
    s.tab[4] = [];
    expect(canDeal(s)).toBe(false);
    expect(dealRow(s)).toBe(false);
  });

  it('prefers same-suit targets and avoids pointless moves to empty columns', () => {
    const s = blank();
    s.tab[0] = [c(0, 7)];
    s.tab[1] = [c(1, 8)];
    s.tab[2] = [c(0, 8)];
    expect(bestMove(s, 0, 0)).toBe(2);
    s.tab[2] = [];
    expect(bestMove(s, 0, 0)).toBe(1);
    s.tab[1] = [c(1, 3)];
    expect(bestMove(s, 0, 0)).toBeNull();
  });

  it('knows when nothing can move', () => {
    const s = blank();
    for (let k = 0; k < 10; k++) s.tab[k] = [c(0, 1 + (k % 2) * 3)];
    expect(isStuck(s)).toBe(true);
    s.tab[0] = [c(0, 3)];
    expect(isStuck(s)).toBe(false);
  });
});
