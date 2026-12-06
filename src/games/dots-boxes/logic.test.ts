import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { C, LINES, R, WIN_POINTS, bestLine, boxesOf, capturing, doubleDeal, draw, hLine, newBoard, openLines, over, safe, sides, vLine, winPoints, type Board } from './logic';

/** Every line drawn and box taken, except those listed (lines open, boxes unowned). */
function nearlyFull(openL: number[], freeBoxes: number[]): Board {
  const b = newBoard();
  b.lines.fill(1);
  b.boxes.fill(1);
  for (const l of openL) b.lines[l] = 0;
  for (const x of freeBoxes) b.boxes[x] = 0;
  b.score = [R * C - freeBoxes.length, 0];
  return b;
}

describe('dots and boxes', () => {
  it('numbers lines and boxes consistently', () => {
    expect(LINES).toBe(60);
    for (let box = 0; box < R * C; box++) for (const l of sides(box)) expect(boxesOf(l)).toContain(box);
    expect(boxesOf(hLine(0, 0))).toEqual([0]);
    expect(boxesOf(vLine(2, 3))).toEqual([2 * C + 2, 2 * C + 3]);
  });

  it('claims a box on its fourth side and keeps the turn', () => {
    const b = newBoard();
    for (const l of [hLine(0, 0), hLine(1, 0), vLine(0, 0)]) {
      draw(b, l);
      b.turn = 1;
    }
    expect(capturing(b)).toEqual([vLine(0, 1)]);
    expect(safe(b)).not.toContain(vLine(0, 1));
    expect(draw(b, vLine(0, 1))).toBe(1);
    expect(b.boxes[0]).toBe(1);
    expect(b.turn).toBe(1);
    expect(draw(b, hLine(5, 4))).toBe(0);
    expect(b.turn).toBe(2);
  });

  it('can complete two boxes with one line', () => {
    // Boxes 0 and 1 each miss only the line between them.
    const b = newBoard();
    for (const l of [hLine(0, 0), hLine(1, 0), vLine(0, 0), hLine(0, 1), hLine(1, 1), vLine(0, 2)]) b.lines[l] = 2;
    expect(draw(b, vLine(0, 1))).toBe(2);
    expect(b.score).toEqual([2, 0]);
  });

  it('the computer takes boxes, avoids giving them, and gives the fewest when it must', () => {
    const b = newBoard();
    for (const l of [hLine(0, 0), hLine(1, 0), vLine(0, 0)]) b.lines[l] = 2;
    b.turn = 2;
    expect(bestLine(b, 'hard', createRng(1))).toBe(vLine(0, 1));

    const e = newBoard();
    e.turn = 2;
    for (let k = 0; k < 20; k++) {
      const l = bestLine(e, 'hard', createRng(k));
      expect(safe(e)).toContain(l);
    }

    // Only a 1-box chain (box 0) and a 2-box chain (boxes 23–24) are left.
    const f = nearlyFull([vLine(0, 0), vLine(0, 1), vLine(4, 3), vLine(4, 4), vLine(4, 5)], [0, 23, 24]);
    f.lines[vLine(4, 2)] = 1;
    f.boxes[22] = 1;
    f.turn = 2;
    expect([vLine(0, 0), vLine(0, 1)]).toContain(bestLine(f, 'hard', createRng(3)));
  });

  it('double-deals on Hard to keep control of a long chain', () => {
    // Boxes 3 and 4 are the end of a chain being taken (3 has three sides);
    // row 4 is a closed five-box chain still to be opened.
    const open = [vLine(0, 4), vLine(0, 5), vLine(4, 0), vLine(4, 1), vLine(4, 2), vLine(4, 3), vLine(4, 4), vLine(4, 5)];
    const b = nearlyFull(open, [3, 4, 20, 21, 22, 23, 24]);
    b.turn = 1;
    expect(safe(b)).toEqual([]);
    expect(doubleDeal(b)).toBe(vLine(0, 5));
    expect(bestLine(b, 'hard', createRng(1))).toBe(vLine(0, 5));
    // Without a long chain to follow, just take the boxes.
    const c = nearlyFull([vLine(0, 4), vLine(0, 5)], [3, 4]);
    expect(doubleDeal(c)).toBeNull();
  });

  it('self-play fills the board and scores wins', () => {
    const rng = createRng(8);
    const b = newBoard();
    while (!over(b)) draw(b, bestLine(b, b.turn === 1 ? 'easy' : 'hard', rng));
    expect(b.score[0] + b.score[1]).toBe(R * C);
    expect(openLines(b)).toEqual([]);
    expect(winPoints(b, 2, 'hard')).toBe(WIN_POINTS.hard + 10 * b.score[1]);
  });
});
