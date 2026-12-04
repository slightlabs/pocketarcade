import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  aimAt,
  cellX,
  cellY,
  COLS,
  createBubbleState,
  DEATH_Y,
  fire,
  neighbours,
  R,
  rowLen,
  SHOOTER,
  stepBubble,
  swap,
  tracePath,
  TUNING,
  W,
  type BubbleEvent,
  type BubbleState,
} from './logic';

const DT = 1 / 120;
const runShot = (s: BubbleState): BubbleEvent[] => {
  const out: BubbleEvent[] = [];
  for (let k = 0; k < 600 && s.shot; k++) out.push(...stepBubble(s, DT));
  return out;
};
/** Rows given as strings of colour digits ('.' empty). */
const board = (s: BubbleState, rows: string[]) => {
  s.grid = rows.map((r, i) => Array.from({ length: rowLen(i) }, (_, c) => (r[c] && r[c] !== '.' ? Number(r[c]) : 0)));
};
/** Fire straight at a target point. */
const shootAt = (s: BubbleState, color: number, x: number, y: number) => {
  s.current = color;
  aimAt(s, x, y);
  fire(s);
  return runShot(s);
};

describe('bubble pop grid', () => {
  it('lays rows of 10 and 9 that fit the width', () => {
    expect(cellX(0, COLS - 1) + R).toBe(W);
    expect(cellX(1, rowLen(1) - 1) + R).toBe(W - R); // odd rows sit half a bubble in
    expect(neighbours(0, 0)).toEqual([[0, 1], [1, 0]]);
    expect(neighbours(1, 0)).toHaveLength(5);
    expect(neighbours(2, 4)).toHaveLength(6);
  });

  it('starts with bubbles in hand that are on the board', () => {
    const s = createBubbleState(createRng(2));
    const colors = new Set(s.grid.flat().filter(Boolean));
    expect(colors.has(s.current)).toBe(true);
    expect(colors.has(s.next)).toBe(true);
    swap(s);
    expect(colors.has(s.current)).toBe(true);
  });
});

describe('bubble pop shooting', () => {
  it('a shot sticks to the bubbles it hits', () => {
    const s = createBubbleState(createRng(2));
    board(s, ['1111111111']);
    const events = shootAt(s, 2, cellX(0, 2), cellY(s, 0));
    expect(events).toContain('stick');
    expect(s.grid[1]!.filter(Boolean)).toHaveLength(1);
  });

  it('bounces off the walls', () => {
    const s = createBubbleState(createRng(2));
    board(s, ['1111111111']);
    s.current = 2;
    s.angle = 0.5;
    fire(s);
    expect(runShot(s)).toContain('bounce');
    const path = tracePath(s, 0.5);
    expect(path.length).toBeGreaterThan(2);
  });

  it('three of a colour pop, and cut-off bubbles fall', () => {
    const s = createBubbleState(createRng(2));
    // Two blues on top hold up a red below; a third blue pops them and the red drops.
    board(s, ['33........', '1.........']);
    const before = s.score;
    const events = shootAt(s, 3, cellX(0, 1), cellY(s, 0) + 2);
    expect(events).toContain('pop');
    expect(events).toContain('drop');
    expect(s.falling).toHaveLength(1);
    expect(s.score - before).toBeGreaterThanOrEqual(3 * 10 + 20);
  });

  it('missed shots bring the ceiling down', () => {
    const s = createBubbleState(createRng(2), 'easy');
    board(s, ['1212121212', '212121212', '1212121212']);
    s.misses = TUNING.easy.misses - 2;
    s.current = 4;
    fire(s);
    runShot(s);
    expect(s.drop).toBe(0);
    s.current = 3;
    fire(s);
    expect(runShot(s)).toContain('ceiling');
    expect(s.drop).toBe(1);
  });

  it('clearing the board scores a bonus and deals a new one', () => {
    const s = createBubbleState(createRng(2));
    board(s, ['22........']);
    const events = shootAt(s, 2, cellX(0, 2), cellY(s, 0));
    expect(events).toContain('clear');
    expect(s.level).toBe(2);
    expect(s.score).toBeGreaterThanOrEqual(500);
    expect(s.grid.flat().some(Boolean)).toBe(true);
  });

  it('ends when bubbles reach the line', () => {
    const s = createBubbleState(createRng(2));
    board(s, ['1212121212']);
    s.drop = Math.floor((DEATH_Y - 60) / (R * Math.sqrt(3)));
    s.current = 4;
    s.angle = Math.PI / 2;
    fire(s);
    const events = runShot(s);
    expect(events).toContain('over');
    expect(SHOOTER.y).toBeGreaterThan(DEATH_Y);
  });
});
