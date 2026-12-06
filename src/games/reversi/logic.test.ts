import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { N, WIN_POINTS, bestMove, count, flips, legalMoves, newBoard, play, winPoints, winner, type Board, type Cell } from './logic';

const at = (r: number, c: number) => r * N + c;

/** A board drawn as text: X dark, O light, . empty. */
const fromText = (rows: string[], turn: 1 | 2 = 1): Board => {
  const b = newBoard();
  b.cells = rows.join('').split('').map((ch) => (ch === 'X' ? 1 : ch === 'O' ? 2 : 0)) as Cell[];
  b.turn = turn;
  return b;
};

describe('reversi', () => {
  it('starts with four discs and four legal moves for Dark', () => {
    const b = newBoard();
    expect(count(b.cells, 1)).toBe(2);
    expect(count(b.cells, 2)).toBe(2);
    expect(legalMoves(b.cells, 1).sort((x, y) => x - y)).toEqual([at(2, 3), at(3, 2), at(4, 5), at(5, 4)]);
  });

  it('flips trapped discs, in several directions at once', () => {
    const b = newBoard();
    expect(play(b, at(2, 3))).toEqual([at(3, 3)]);
    expect(count(b.cells, 1)).toBe(4);
    expect(b.turn).toBe(2);
    expect(play(b, at(0, 0))).toBeNull();

    const multi = fromText([
      'X.X.X...',
      '.OOO....',
      'XO.OX...',
      '.OOO....',
      'X.X.X...',
      '........',
      '........',
      '........',
    ]);
    expect(flips(multi.cells, at(2, 2), 1)).toHaveLength(8);
  });

  it('passes when a side has no move, and ends when neither does', () => {
    // Light has no move after Dark plays; Dark moves again.
    const b = fromText([
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXX',
      'XXXXXXXO',
      'XXXXXX..',
    ]);
    expect(play(b, at(7, 7))).not.toBeNull();
    // Board now has one empty square and no light discs: game over.
    expect(b.over).toBe(true);
    expect(winner(b)).toBe(1);

    // Dark plays; Light then has no move, so Dark goes again.
    const p = fromText(['XO.O....', ...Array(7).fill('........')]);
    expect(play(p, at(0, 2))).toEqual([at(0, 1)]);
    expect(p.passed).toBe(2);
    expect(p.turn).toBe(1);
    expect(p.over).toBe(false);
    expect(legalMoves(p.cells, 1)).toEqual([at(0, 4)]);
  });

  it('the computer takes a corner when it can', () => {
    const b = fromText(
      [
        '........',
        '.X......',
        '..O.....',
        '...XO...',
        '...OX...',
        '........',
        '........',
        '........',
      ],
      2,
    );
    expect(legalMoves(b.cells, 2)).toContain(at(0, 0));
    for (const level of ['normal', 'hard'] as const) expect(bestMove(b, level, createRng(2))).toBe(at(0, 0));
  });

  it('plays a whole game against itself without breaking the rules', () => {
    const b = newBoard();
    const rng = createRng(5);
    let guard = 0;
    while (!b.over && guard++ < 100) {
      const m = bestMove(b, 'easy', rng);
      expect(legalMoves(b.cells, b.turn)).toContain(m);
      play(b, m);
    }
    expect(b.over).toBe(true);
    expect(count(b.cells, 1) + count(b.cells, 2)).toBeLessThanOrEqual(64);
  });

  it('scores a win by level and margin', () => {
    const b = fromText(['XXXXXXXX', 'XXXXXXXX', 'OOOOOOOO', ...Array(5).fill('........')]);
    expect(winPoints(b, 1, 'normal')).toBe(WIN_POINTS.normal + 10 * 8);
    b.cells[at(7, 7)] = 1;
    expect(winPoints(b, 1, 'hard')).toBe(WIN_POINTS.hard + 10 * 9);
  });
});
