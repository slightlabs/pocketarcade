import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { autoStep, bestMove, canMove, deal, fitsOn, isRun, isSafe, isStuck, maxRun, move, undo, type Card, type FreeState } from './logic';

let id = 1000;
const c = (suit: number, rank: number): Card => ({ suit, rank, id: id++ });
const blank = (cells = 4): FreeState => ({ tab: Array.from({ length: 8 }, () => []), cells: Array.from({ length: cells }, () => null), found: [[], [], [], []], moves: 0, score: 0, history: [], won: false });

describe('freecell', () => {
  it('deals all 52 cards into 7,7,7,7,6,6,6,6', () => {
    const s = deal(createRng(1), 3);
    expect(s.tab.map((x) => x.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]);
    expect(new Set(s.tab.flat().map((x) => x.id)).size).toBe(52);
    expect(s.cells).toEqual([null, null, null]);
  });

  it('stacks alternating colours one lower', () => {
    expect(fitsOn(c(1, 6), c(0, 7))).toBe(true);
    expect(fitsOn(c(2, 6), c(1, 7))).toBe(false);
    expect(fitsOn(c(1, 5), c(0, 7))).toBe(false);
    expect(isRun([c(0, 9), c(1, 8), c(3, 7)], 0)).toBe(true);
    expect(isRun([c(0, 9), c(3, 8)], 0)).toBe(false);
  });

  it('limits run moves by free cells and empty columns', () => {
    const s = blank();
    expect(maxRun(s, false)).toBe(5 * 2 ** 8);
    s.tab = s.tab.map((_, k) => [c(k % 4, 13)]);
    expect(maxRun(s, false)).toBe(5);
    s.cells = [c(0, 1), c(0, 2), null, null];
    expect(maxRun(s, false)).toBe(3);
    s.tab[7] = [];
    expect(maxRun(s, false)).toBe(6);
    expect(maxRun(s, true)).toBe(3);
  });

  it('moves runs, cells and foundations, with undo', () => {
    const s = blank();
    s.tab[0] = [c(0, 9), c(1, 8), c(0, 7)];
    s.tab[1] = [c(2, 9)];
    s.tab[2] = [c(3, 1)];
    for (let k = 3; k < 8; k++) s.tab[k] = [c(0, 13)];
    // Run 8♥ 7♠ can go onto... nothing red 9 needs black 8: 9♦ takes black 8, not 8♥.
    expect(canMove(s, { kind: 'tab', col: 0, index: 1 }, { kind: 'tab', col: 1 })).toBe(false);
    expect(move(s, { kind: 'tab', col: 2, index: 0 }, { kind: 'found' })).toBe(true);
    expect(s.found[3]).toHaveLength(1);
    expect(s.score).toBe(10);
    expect(move(s, { kind: 'tab', col: 0, index: 2 }, { kind: 'cell', i: 0 })).toBe(true);
    expect(canMove(s, { kind: 'cell', i: 0 }, { kind: 'cell', i: 1 })).toBe(true);
    expect(undo(s)).toBe(true);
    expect(s.cells[0]).toBeNull();
    expect(s.tab[0]).toHaveLength(3);
  });

  it('sends only safe cards home automatically', () => {
    const s = blank();
    s.found = [[c(0, 1), c(0, 2)], [c(1, 1)], [c(2, 1), c(2, 2)], [c(3, 1), c(3, 2)]];
    s.tab[0] = [c(1, 2)];
    s.tab[1] = [c(0, 3)];
    // 2♥ is safe (rank ≤ 2); 3♠ needs both reds at 2+: hearts is at 1 until 2♥ goes.
    expect(isSafe(s, s.tab[1]![0]!)).toBe(false);
    expect(autoStep(s)).toBe(true);
    expect(s.found[1]).toHaveLength(2);
    expect(isSafe(s, s.tab[1]![0]!)).toBe(true);
    expect(autoStep(s)).toBe(true);
    expect(autoStep(s)).toBe(false);
  });

  it('picks sensible tap destinations', () => {
    const s = blank();
    s.tab[0] = [c(0, 5), c(1, 4)];
    s.tab[1] = [c(3, 5)];
    for (let k = 2; k < 8; k++) s.tab[k] = [c(2, 13)];
    expect(bestMove(s, { kind: 'tab', col: 0, index: 1 })).toEqual({ kind: 'tab', col: 1 });
    s.tab[1] = [c(2, 5)];
    expect(bestMove(s, { kind: 'tab', col: 0, index: 1 })).toEqual({ kind: 'cell', i: 0 });
  });

  it('wins with a bonus and detects being stuck', () => {
    const s = blank();
    s.found = [0, 1, 2, 3].map((suit) => Array.from({ length: suit === 0 ? 12 : 13 }, (_, k) => c(suit, k + 1)));
    s.tab[0] = [c(0, 13)];
    s.moves = 100;
    expect(move(s, { kind: 'tab', col: 0, index: 0 }, { kind: 'found' })).toBe(true);
    expect(s.won).toBe(true);
    expect(s.score).toBe(10 + 400 - 101);

    const t = blank(1);
    t.cells = [c(1, 13)];
    t.tab = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [c(k % 2 ? 1 : 2, 3 + (k % 3))]);
    expect(isStuck(t)).toBe(true);
  });
});
