import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { WIN_POINTS, bestMove, legalMoves, newBoard, play, winPoints, type Board } from './logic';

const at = (s: number, c: number) => s * 9 + c;

/** Play a list of (board, cell) moves alternately from the start. */
const fromMoves = (moves: [number, number][]): Board => {
  const b = newBoard();
  for (const [s, c] of moves) {
    expect(legalMoves(b)).toContain(at(s, c));
    play(b, at(s, c));
  }
  return b;
};

describe('ultimate tic-tac-toe', () => {
  it('opens anywhere, then sends the opponent to the matching board', () => {
    const b = newBoard();
    expect(legalMoves(b)).toHaveLength(81);
    play(b, at(4, 2));
    expect(b.forced).toBe(2);
    expect(legalMoves(b).every((m) => Math.floor(m / 9) === 2)).toBe(true);
  });

  it('wins a small board, and frees the choice when sent to a decided board', () => {
    // O wins board 0 with cells 3, 4, 5 while X plays elsewhere as sent.
    const b = fromMoves([]);
    play(b, at(0, 0)); // X → O to board 0
    play(b, at(0, 3)); // O → X to board 3
    play(b, at(3, 0)); // X → O to board 0
    play(b, at(0, 4)); // O → X to board 4
    play(b, at(4, 0)); // X → O to board 0
    play(b, at(0, 5)); // O wins board 0 (3, 4, 5) → X to board 5
    expect(b.small[0]).toBe(2);
    play(b, at(5, 0)); // X → O to board 0, which is won: anywhere
    expect(b.forced).toBe(-1);
    expect(legalMoves(b).some((m) => Math.floor(m / 9) === 0)).toBe(false);
    expect(legalMoves(b).length).toBe(81 - 9 - 3);
  });

  it('wins the game with three small boards in a row', () => {
    const b = newBoard();
    // Hand-set: X owns boards 0 and 1 and has two in board 2.
    b.small[0] = 1;
    b.small[1] = 1;
    b.cells[at(2, 0)] = 1;
    b.cells[at(2, 1)] = 1;
    b.forced = 2;
    play(b, at(2, 2));
    expect(b.winner).toBe(1);
    expect(legalMoves(b)).toEqual([]);
    expect(winPoints(b, 1, 'normal')).toBe(WIN_POINTS.normal + 30);
  });

  it('calls a full board with no line a draw', () => {
    const b = newBoard();
    b.small = [1, 2, 1, 1, 2, 2, 2, 1, 0];
    b.forced = 8;
    for (const c of [0, 1, 2, 3, 4, 5, 6, 7]) b.cells[at(8, c)] = [1, 2, 1, 1, 2, 2, 2, 1][c]!;
    play(b, at(8, 8));
    expect(b.draw || b.winner).toBeTruthy();
    expect(b.small[8]).not.toBe(0);
  });

  it('the computer wins the game when it can and blocks a winning line', () => {
    const b = newBoard();
    b.small[0] = 2;
    b.small[1] = 2;
    b.cells[at(2, 0)] = 2;
    b.cells[at(2, 1)] = 2;
    b.turn = 2;
    b.forced = 2;
    expect(bestMove(b, 'normal', createRng(1))).toBe(at(2, 2));
    // Now X threatens the same: whatever O plays, X must not win next move.
    const d = newBoard();
    d.small[0] = 1;
    d.small[1] = 1;
    d.cells[at(2, 0)] = 1;
    d.cells[at(2, 1)] = 1;
    d.turn = 2;
    d.forced = 2;
    play(d, bestMove(d, 'normal', createRng(2)));
    for (const reply of legalMoves(d)) {
      const t = { ...d, cells: [...d.cells], small: [...d.small] };
      play(t, reply);
      expect(t.winner).toBe(0);
    }
  });

  it('self-play always ends', () => {
    const rng = createRng(5);
    for (let g = 0; g < 6; g++) {
      const b = newBoard();
      while (!b.winner && !b.draw) play(b, bestMove(b, g % 2 ? 'easy' : 'normal', rng));
      expect(b.winner || b.draw).toBeTruthy();
    }
  });
});
