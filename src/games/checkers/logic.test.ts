import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { N, QUIET_LIMIT, WIN_POINTS, applyMove, bestMove, legalMoves, newBoard, pieces, winPoints, type Board, type Piece } from './logic';

const at = (r: number, c: number) => r * N + c;

/** r red man, R red king, w white man, W white king, . empty. */
const fromText = (rows: string[], turn: 1 | 2 = 1): Board => {
  const b = newBoard();
  b.cells = rows.join('').split('').map((ch) => ({ r: 1, w: 2, R: 3, W: 4 })[ch] ?? 0) as Piece[];
  b.turn = turn;
  return b;
};

describe('checkers', () => {
  it('sets up twelve pieces each on dark squares, red to move with seven steps', () => {
    const b = newBoard();
    expect(pieces(b.cells, 1).men).toBe(12);
    expect(pieces(b.cells, 2).men).toBe(12);
    expect(b.cells.every((p, i) => !p || (Math.floor(i / N) + (i % N)) % 2 === 1)).toBe(true);
    expect(legalMoves(b)).toHaveLength(7);
  });

  it('forces captures and chains multi-jumps', () => {
    const b = fromText([
      '........',
      '........',
      '.....w..',
      '........',
      '...w....',
      '..r.....',
      '........',
      '........',
    ]);
    const moves = legalMoves(b);
    // Only the capture is allowed, and it continues through two jumps.
    expect(moves).toHaveLength(1);
    expect(moves[0]).toEqual({ from: at(5, 2), path: [at(3, 4), at(1, 6)], captured: [at(4, 3), at(2, 5)] });
    applyMove(b, moves[0]!);
    expect(pieces(b.cells, 2).men).toBe(0);
    expect(b.cells[at(1, 6)]).toBe(1);
    expect(b.winner).toBe(1);
  });

  it('offers every capture route and lets men only move forwards', () => {
    const b = fromText([
      '........',
      '........',
      '........',
      '........',
      '..w.w...',
      '...r....',
      '........',
      '........',
    ]);
    expect(legalMoves(b).map((m) => m.path[0]).sort()).toEqual([at(3, 1), at(3, 5)].sort());
    const back = fromText(['........', '........', '........', '...r....', '........', '........', '........', '........']);
    expect(legalMoves(back).every((m) => Math.floor(m.path[0]! / N) === 2)).toBe(true);
  });

  it('crowns a man on the far row, which ends its move', () => {
    const b = fromText([
      '........',
      '..w.....',
      '...r....',
      '........',
      '........',
      '........',
      '........',
      '........',
    ]);
    // Red jumps onto the back row and is crowned.
    const m = legalMoves(b)[0]!;
    expect(m.path).toEqual([at(0, 1)]);
    applyMove(b, m);
    expect(b.cells[at(0, 1)]).toBe(3);
    // A king moves both ways.
    const k = fromText(['........', '........', '........', '...R....', '........', '........', '........', '........']);
    expect(legalMoves(k)).toHaveLength(4);
  });

  it('wins when the opponent has no pieces or no moves, and draws after quiet play', () => {
    const b = fromText(['........', '........', '..w.....', '...r....', '........', '........', '........', '........']);
    applyMove(b, legalMoves(b).find((m) => m.captured.length)!);
    expect(b.winner).toBe(1);

    const blocked = fromText(['w.......', '.r......', '..r.....', '........', '........', '........', '........', '.......r'], 1);
    applyMove(blocked, legalMoves(blocked).find((m) => m.from === at(7, 7))!);
    expect(blocked.winner).toBe(1); // white's man at the corner is stuck

    const kings = fromText(['.......W', '........', '........', '........', '........', '........', '........', 'R.......']);
    kings.quiet = QUIET_LIMIT - 1;
    applyMove(kings, legalMoves(kings)[0]!);
    expect(kings.draw).toBe(true);
  });

  it('the computer takes a free piece, and self-play stays legal', () => {
    const b = fromText(['........', '........', '........', '........', '..w.....', '...r....', '........', '.......r'], 2);
    // White must capture (it's compulsory) and should.
    expect(bestMove(b, 'normal', createRng(1))!.captured).toHaveLength(1);

    const g = newBoard();
    const rng = createRng(4);
    for (let ply = 0; ply < 300 && !g.winner && !g.draw; ply++) {
      const m = bestMove(g, 'easy', rng)!;
      expect(legalMoves(g)).toContainEqual(m);
      applyMove(g, m);
    }
    expect(g.winner || g.draw).toBeTruthy();
  });

  it('scores wins by level and pieces left', () => {
    const b = fromText(['........', '........', '........', '...r....', '.....R..', '........', '........', '........']);
    expect(winPoints(b, 1, 'easy')).toBe(WIN_POINTS.easy + 20 + 30);
  });
});
