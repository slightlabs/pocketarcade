import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { COLS, ROWS, WIN_POINTS, bestMove, canDrop, drop, evaluate, landingRow, newBoard, validCols, winPoints, type Board } from './logic';

const playAll = (b: Board, cols: number[]) => cols.forEach((c) => drop(b, c));

describe('four in a row', () => {
  it('drops discs to the lowest free square and alternates turns', () => {
    const b = newBoard();
    expect(drop(b, 3)).toBe(ROWS - 1);
    expect(b.turn).toBe(2);
    expect(drop(b, 3)).toBe(ROWS - 2);
    expect(landingRow(b, 3)).toBe(ROWS - 3);
    expect(b.cells[(ROWS - 1) * COLS + 3]).toBe(1);
    expect(b.cells[(ROWS - 2) * COLS + 3]).toBe(2);
  });

  it('refuses full columns', () => {
    const b = newBoard();
    for (let k = 0; k < ROWS; k++) drop(b, 0);
    expect(canDrop(b, 0)).toBe(false);
    expect(drop(b, 0)).toBe(-1);
    expect(validCols(b)).not.toContain(0);
  });

  it('finds wins across, down and on both diagonals', () => {
    const across = newBoard();
    playAll(across, [0, 0, 1, 1, 2, 2, 3]);
    expect(across.winner).toBe(1);
    expect(across.line).toHaveLength(4);

    const down = newBoard();
    playAll(down, [0, 1, 0, 1, 0, 1, 0]);
    expect(down.winner).toBe(1);

    const diag = newBoard();
    playAll(diag, [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
    expect(diag.winner).toBe(1);

    const anti = newBoard();
    playAll(anti, [6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]);
    expect(anti.winner).toBe(1);
    expect(drop(anti, 1)).toBe(-1); // no moves after a win
  });

  it('declares a draw on a full board with no line', () => {
    const b = newBoard();
    // Columns filled in pairs so no four line up.
    const order = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5, 4, 5, 4, 5, 4, 6, 6, 6, 6, 6, 6];
    playAll(b, order);
    expect(b.winner).toBe(0);
    expect(b.draw).toBe(true);
  });

  it('the computer takes a win and blocks a loss', () => {
    const rng = createRng(1);
    // Player 2 to move with three in a row ready.
    const win = newBoard();
    playAll(win, [0, 4, 0, 4, 6, 4]);
    // Player 1 has 0,0 and 6; player 2 has three in column 4. Player 1 moves: must block column 4.
    expect(bestMove(win, 'normal', rng)).toBe(4);
    drop(win, 0);
    // Now player 2 can win in column 4.
    expect(bestMove(win, 'normal', rng)).toBe(4);
    for (const level of ['normal', 'hard'] as const) {
      const b = newBoard();
      playAll(b, [0, 6, 1, 6, 2]);
      // Player 1 has 0-1-2 along the bottom; player 2 must block column 3.
      expect(bestMove(b, level, rng)).toBe(3);
    }
  });

  it('scores wins by level and speed, and rates threats', () => {
    const b = newBoard();
    playAll(b, [0, 0, 1, 1, 2, 2, 3]);
    expect(winPoints(b, 'easy')).toBe(WIN_POINTS.easy + 5 * (42 - 7));
    expect(winPoints(b, 'hard')).toBeGreaterThan(winPoints(b, 'normal'));
    const t = newBoard();
    playAll(t, [0, 6, 1, 6, 2]);
    expect(evaluate(t.cells, 1)).toBeGreaterThan(evaluate(t.cells, 2));
  });
});
