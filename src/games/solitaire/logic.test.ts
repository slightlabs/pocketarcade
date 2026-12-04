import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  autoStep,
  bestMove,
  canAutoFinish,
  canMove,
  canStack,
  deal,
  drawStock,
  isStuck,
  move,
  undo,
  WIN_BONUS,
  type Card,
  type SolState,
} from './logic';

const card = (rank: number, suit: number, up = true): Card => ({ rank, suit, up });
/** An empty table to arrange by hand. */
const blank = (): SolState => {
  const s = deal(createRng(1));
  s.stock = [];
  s.waste = [];
  s.found = [[], [], [], []];
  s.tab = [[], [], [], [], [], [], []];
  return s;
};

describe('solitaire deal', () => {
  it('deals 28 cards to the tableau with one face up per column, 24 in the stock', () => {
    const s = deal(createRng(3));
    expect(s.tab.map((c) => c.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s.tab.every((c) => c.filter((x) => x.up).length === 1 && c[c.length - 1]!.up)).toBe(true);
    expect(s.stock).toHaveLength(24);
    const all = [...s.stock, ...s.tab.flat()].map((c) => c.suit * 13 + c.rank);
    expect(new Set(all).size).toBe(52);
  });
});

describe('solitaire rules', () => {
  it('stacks down in alternating colours; only Kings on empty columns', () => {
    expect(canStack(card(6, 1), card(7, 0))).toBe(true); // red 6 on black 7
    expect(canStack(card(6, 3), card(7, 0))).toBe(false); // black on black
    expect(canStack(card(5, 1), card(7, 0))).toBe(false);
    expect(canStack(card(13, 2), undefined)).toBe(true);
    expect(canStack(card(12, 2), undefined)).toBe(false);
  });

  it('draws one or three, and recycles the waste', () => {
    const s = deal(createRng(3), 3);
    drawStock(s);
    expect(s.waste).toHaveLength(3);
    expect(s.stock).toHaveLength(21);
    for (let i = 0; i < 7; i++) drawStock(s);
    expect(s.stock).toHaveLength(0);
    drawStock(s);
    expect(s.stock).toHaveLength(24);
    expect(s.score).toBe(0); // free in Draw 3
    const one = deal(createRng(3), 1);
    for (let i = 0; i < 25; i++) drawStock(one);
    expect(one.recycles).toBe(1);
  });

  it('moves runs, turns the uncovered card, and scores', () => {
    const s = blank();
    s.tab[0] = [card(9, 0, false), card(8, 1), card(7, 0)];
    s.tab[1] = [card(9, 3)];
    expect(move(s, { kind: 'tab', col: 0, index: 1 }, { kind: 'tab', col: 1 })).toBe(true);
    expect(s.tab[1]!.map((c) => c.rank)).toEqual([9, 8, 7]);
    expect(s.tab[0]![0]!.up).toBe(true);
    expect(s.score).toBe(5);
    expect(move(s, { kind: 'tab', col: 1, index: 0 }, { kind: 'tab', col: 0 })).toBe(false);
  });

  it('builds foundations by suit from the Ace', () => {
    const s = blank();
    s.waste = [card(1, 2)];
    s.tab[0] = [card(2, 2)];
    expect(canMove(s, { kind: 'tab', col: 0, index: 0 }, { kind: 'found', f: 0 })).toBe(false);
    move(s, { kind: 'waste' }, { kind: 'found', f: 0 });
    move(s, { kind: 'tab', col: 0, index: 0 }, { kind: 'found', f: 0 });
    expect(s.found[0]).toHaveLength(2);
    expect(s.score).toBe(20);
  });

  it('a tap prefers the foundation, then a column', () => {
    const s = blank();
    s.waste = [card(1, 0)];
    expect(bestMove(s, { kind: 'waste' })).toEqual({ kind: 'found', f: 0 });
    s.waste = [card(5, 1)];
    s.tab[3] = [card(6, 0)];
    expect(bestMove(s, { kind: 'waste' })).toEqual({ kind: 'tab', col: 3 });
    s.waste = [card(4, 1)];
    expect(bestMove(s, { kind: 'waste' })).toBeNull();
  });

  it('undo restores the table and the score', () => {
    const s = deal(createRng(3));
    const before = JSON.stringify(s.tab);
    drawStock(s);
    drawStock(s);
    undo(s);
    undo(s);
    expect(JSON.stringify(s.tab)).toBe(before);
    expect(s.stock).toHaveLength(24);
    expect(undo(s)).toBe(false);
  });
});

describe('solitaire endings', () => {
  it('finishes itself once everything is face up, and wins', () => {
    const s = blank();
    // All four suits laid out in columns, King at the bottom.
    for (let suit = 0; suit < 4; suit++) for (let r = 13; r >= 1; r--) s.tab[suit]!.push(card(r, suit));
    expect(canAutoFinish(s)).toBe(true);
    let guard = 0;
    while (autoStep(s) && guard++ < 100);
    expect(s.won).toBe(true);
    expect(s.found.every((p) => p.length === 13)).toBe(true);
    expect(s.score).toBe(52 * 10 + WIN_BONUS);
  });

  it('knows when no moves are left, and when they are', () => {
    const s = blank();
    s.tab[0] = [card(9, 0, false), card(5, 0)];
    s.tab[1] = [card(9, 1, false), card(5, 3)];
    s.stock = [card(12, 0, false)];
    expect(isStuck(s)).toBe(true);
    s.stock.push(card(4, 1, false)); // a red 4 fits on a black 5
    expect(isStuck(s)).toBe(false);
  });

  it('a simple bot wins some deals and never makes an illegal move', () => {
    let wins = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = deal(createRng(seed));
      let idle = 0;
      for (let step = 0; step < 2000 && !s.won && idle < 60; step++) {
        if (canAutoFinish(s)) {
          autoStep(s);
          continue;
        }
        let moved = false;
        // Foundations first, then tableau moves that uncover cards, then the waste.
        for (let c = 0; c < 7 && !moved; c++) {
          const col = s.tab[c]!;
          if (!col.length) continue;
          const dst = bestMove(s, { kind: 'tab', col: c, index: col.length - 1 });
          if (dst?.kind === 'found') moved = move(s, { kind: 'tab', col: c, index: col.length - 1 }, dst);
        }
        for (let c = 0; c < 7 && !moved; c++) {
          const col = s.tab[c]!;
          const first = col.findIndex((x) => x.up);
          if (first < 0 || (first === 0 && col[0]!.rank === 13)) continue;
          const dst = bestMove(s, { kind: 'tab', col: c, index: first });
          if (dst?.kind === 'tab') moved = move(s, { kind: 'tab', col: c, index: first }, dst);
        }
        if (!moved && s.waste.length) {
          const dst = bestMove(s, { kind: 'waste' });
          if (dst) moved = move(s, { kind: 'waste' }, dst);
        }
        if (moved) idle = 0;
        else {
          idle++;
          drawStock(s);
        }
      }
      if (s.won) wins++;
      const all = [...s.stock, ...s.waste, ...s.found.flat(), ...s.tab.flat()];
      expect(new Set(all.map((c) => c.suit * 13 + c.rank)).size).toBe(52);
    }
    expect(wins).toBeGreaterThan(2);
  });
});
