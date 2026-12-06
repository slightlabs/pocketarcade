import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  COLS,
  ROWS,
  createState,
  ghostY,
  gravityInterval,
  hardDrop,
  holdPiece,
  levelFor,
  lockActive,
  move,
  onGround,
  resolveClear,
  rotate,
  softStep,
  stepDown,
  type TetrisState,
} from './logic';

const state = (seed = 1): TetrisState => createState(createRng(seed));

/** Force the active piece and pre-fill the board for a controlled test. */
const setup = (
  s: TetrisState,
  active: { type: number; rot: number; x: number; y: number } | null,
  filled: [number, number][] = [], // [index, value] board cells
): TetrisState => {
  s.board.fill(0);
  for (const [i, v] of filled) s.board[i] = v;
  s.active = active ? { ...active } : null;
  s.clearing = null;
  s.over = false;
  s.canHold = true;
  s.score = 0;
  s.lines = 0;
  s.level = 1;
  return s;
};

const bottomRow = (cols: number[], value = 1) => cols.map((c) => [(ROWS - 1) * COLS + c, value] as [number, number]);

describe('block drop basics', () => {
  it('spawns a piece and deals 7-bags', () => {
    const s = state();
    expect(s.active).not.toBeNull();
    expect(s.board.every((v) => v === 0)).toBe(true);
    // Two bags dealt; one piece is already active, so 13 remain queued.
    expect(s.queue).toHaveLength(13);
    const firstBag = [s.active!.type, ...s.queue.slice(0, 6)].sort();
    const secondBag = s.queue.slice(6).sort();
    expect(firstBag).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(secondBag).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('moves sideways but not through walls or blocks', () => {
    // J piece flush against the left wall.
    const s = setup(state(), { type: 5, rot: 0, x: 0, y: 5 });
    expect(move(s, -1)).toBe(false);
    expect(move(s, 1)).toBe(true);
    expect(s.active!.x).toBe(1);
    s.board[5 * COLS + 2] = 1; // blocks the next step right
    expect(move(s, 1)).toBe(false);
  });

  it('rotates, using wall kicks when boxed in', () => {
    const s = setup(state(), { type: 2, rot: 0, x: 4, y: 5 });
    expect(rotate(s, 1)).toBe(true);
    expect(s.active!.rot).toBe(1);
    // Vertical I against the right edge kicks left to fit horizontal.
    const t = setup(state(), { type: 0, rot: 1, x: 8, y: 5 });
    expect(rotate(t, 1)).toBe(true);
    expect(t.active!.rot).toBe(2);
  });

  it('gravity steps down, then locks and spawns the next piece', () => {
    const s = setup(state(), { type: 1, rot: 0, x: 4, y: 0 });
    expect(onGround(s)).toBe(false);
    let guard = 0;
    while (!onGround(s) && guard++ < 30) stepDown(s);
    expect(onGround(s)).toBe(true);
    const before = s.active;
    expect(stepDown(s)).toBe('locked');
    expect(s.active).not.toBe(before);
    expect(s.active).not.toBeNull();
  });

  it('soft drop scores per cell and hard drop scores double', () => {
    const soft = setup(state(), { type: 1, rot: 0, x: 4, y: 0 });
    let moved = 0;
    while (softStep(soft) === 'moved') moved++;
    expect(moved).toBe(18); // O piece rests on row 18
    expect(soft.score).toBe(moved);

    const hard = setup(state(), { type: 1, rot: 0, x: 4, y: 0 });
    const dist = ghostY(hard) - hard.active!.y;
    const { dist: d, result } = hardDrop(hard);
    expect(d).toBe(dist);
    expect(result.rows).toEqual([]);
    expect(hard.score).toBe(dist * 2);
  });
});

describe('block drop line clears', () => {
  it('a single filled row flashes, then clears for 100 × level', () => {
    // Bottom row missing only columns 0–2; an L piece fills them.
    const s = setup(state(), { type: 6, rot: 0, x: 0, y: ROWS - 2 }, bottomRow([3, 4, 5, 6, 7, 8, 9]));
    const res = lockActive(s);
    expect(res.rows).toEqual([ROWS - 1]);
    expect(res.points).toBe(100);
    expect(s.score).toBe(100);
    expect(s.lines).toBe(1);
    expect(s.clearing).toEqual([ROWS - 1]);
    expect(s.active).toBeNull(); // waits for the flash
    resolveClear(s);
    // Only the L piece's upper cell survives, dropped one row by the clear.
    expect(s.board.filter((v) => v !== 0)).toEqual([7]);
    expect(s.board[(ROWS - 1) * COLS + 2]).toBe(7);
    expect(s.active).not.toBeNull();
  });

  it('four rows at once is a Tetris for 800 × level', () => {
    // Rows 16–19 filled except column 0; a vertical I completes them all.
    const filled: [number, number][] = [];
    for (let r = 16; r < ROWS; r++) for (let c = 1; c < COLS; c++) filled.push([r * COLS + c, 2]);
    const s = setup(state(), { type: 0, rot: 1, x: 0, y: 16 }, filled);
    const res = lockActive(s);
    expect(res.rows).toEqual([16, 17, 18, 19]);
    expect(res.points).toBe(800);
    expect(s.lines).toBe(4);
    expect(s.level).toBe(1); // 4 lines < 10
  });

  it('levels up every ten cleared lines', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(9)).toBe(1);
    expect(levelFor(10)).toBe(2);
    expect(levelFor(25)).toBe(3);

    const s = setup(state(), { type: 6, rot: 0, x: 0, y: ROWS - 2 }, bottomRow([3, 4, 5, 6, 7, 8, 9]));
    s.lines = 9;
    lockActive(s);
    expect(s.lines).toBe(10);
    expect(s.level).toBe(2);
  });
});

describe('block drop hold and game over', () => {
  it('holds once per drop, then swaps back after a lock', () => {
    const s = setup(state(), { type: 3, rot: 0, x: 4, y: 0 });
    expect(holdPiece(s)).toBe(true);
    expect(s.hold).toBe(3);
    expect(s.canHold).toBe(false);
    expect(holdPiece(s)).toBe(false); // can't hold again before locking

    hardDrop(s);
    expect(s.canHold).toBe(true);
    const second = s.active!.type;
    expect(holdPiece(s)).toBe(true);
    expect(s.active!.type).toBe(3);
    expect(s.hold).toBe(second);
    expect(s.canHold).toBe(false);
  });

  it('ends when a new piece cannot spawn', () => {
    // Wall off the top ten rows (leaving column 9 open so no row is full)
    // so the next spawn collides.
    const filled: [number, number][] = [];
    for (let r = 0; r < 10; r++) for (let c = 0; c < COLS - 1; c++) filled.push([r * COLS + c, 1]);
    const s = setup(state(), { type: 1, rot: 0, x: 0, y: 18 }, filled);
    hardDrop(s);
    expect(s.over).toBe(true);
    expect(s.active).toBeNull();
  });
});

describe('block drop pacing', () => {
  it('easy is slower than normal, which is slower than hard', () => {
    for (const level of [1, 5, 12]) {
      expect(gravityInterval(level, 'easy')).toBeGreaterThan(gravityInterval(level, 'normal'));
      expect(gravityInterval(level, 'normal')).toBeGreaterThan(gravityInterval(level, 'hard'));
    }
    expect(gravityInterval(10, 'normal')).toBeLessThan(gravityInterval(1, 'normal'));
  });
});
