import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  applyGravity,
  COLS,
  createChainState,
  dropInterval,
  findPops,
  ghost,
  hardDrop,
  idx,
  move,
  POINTS_PER_ORB,
  rotate,
  ROWS,
  satellite,
  SPAWN_COL,
  stepChain,
  type Board,
  type ChainEvent,
  type ChainState,
} from './logic';

const DT = 1 / 120;
const run = (s: ChainState, seconds: number): ChainEvent[] => {
  const out: ChainEvent[] = [];
  for (let t = 0; t < seconds; t += DT) out.push(...stepChain(s, DT));
  return out;
};
const empty = (): Board => new Array<number>(COLS * ROWS).fill(0);
/** Fill cells from the bottom: rows given top-to-bottom as strings of digits/dots. */
const board = (rows: string[]): Board => {
  const b = empty();
  const top = ROWS - rows.length;
  rows.forEach((r, i) => [...r].forEach((ch, c) => (b[idx(c, top + i)] = ch === '.' ? 0 : Number(ch))));
  return b;
};

describe('glow chain board rules', () => {
  it('gravity compacts columns and reports moves', () => {
    const b = board(['1.....', '......', '2.....']);
    const falls = applyGravity(b);
    expect(falls).toEqual([{ col: 0, from: ROWS - 3, to: ROWS - 2, color: 1 }]);
    expect(b[idx(0, ROWS - 2)]).toBe(1);
    expect(b[idx(0, ROWS - 1)]).toBe(2);
  });

  it('finds groups of four or more, in any shape', () => {
    expect(findPops(board(['111...']))).toHaveLength(0);
    expect(findPops(board(['1111..']))).toHaveLength(4);
    expect(findPops(board(['1.....', '11....', '1.....']))).toHaveLength(4);
    expect(findPops(board(['12....', '12....', '12....', '12....']))).toHaveLength(8);
  });
});

describe('glow chain controls', () => {
  it('spawns a pair at the top centre with the satellite above', () => {
    const s = createChainState(createRng(1));
    expect(s.pair).toMatchObject({ col: SPAWN_COL, row: 0, rot: 0 });
    expect(satellite(s.pair!)).toEqual([SPAWN_COL, -1]);
  });

  it('moves within the walls', () => {
    const s = createChainState(createRng(1));
    for (let i = 0; i < 10; i++) move(s, -1);
    expect(s.pair!.col).toBe(0);
    for (let i = 0; i < 10; i++) move(s, 1);
    expect(s.pair!.col).toBe(COLS - 1);
  });

  it('rotates all the way round, kicking off walls', () => {
    const s = createChainState(createRng(1));
    run(s, 2); // fall a little so the satellite fits below
    for (let i = 0; i < 4; i++) expect(rotate(s, 1)).toBe(true);
    expect(s.pair!.rot).toBe(0);
    for (let i = 0; i < 10; i++) move(s, 1);
    rotate(s, 1); // satellite would go right, past the wall: kicked left
    expect(s.pair!.rot).toBe(1);
    expect(s.pair!.col).toBe(COLS - 2);
  });

  it('falls over time, faster at higher levels and with soft drop', () => {
    const s = createChainState(createRng(1));
    const r0 = s.pair!.row;
    run(s, dropInterval(s) * 2.5);
    expect(s.pair!.row).toBe(r0 + 2);
    expect(dropInterval({ level: 5, difficulty: 'normal' })).toBeLessThan(dropInterval({ level: 1, difficulty: 'normal' }));
    s.soft = true;
    run(s, 0.2);
    expect(s.pair!.row).toBeGreaterThan(r0 + 4);
  });

  it('hard drop lands the pair and scores', () => {
    const s = createChainState(createRng(1));
    const rows = hardDrop(s);
    expect(rows).toBe(ROWS - 1);
    expect(s.score).toBe(rows * 2);
    expect(s.phase).toBe('settle');
    run(s, 0.5);
    expect(s.board.filter(Boolean)).toHaveLength(2);
    expect(s.pair).not.toBeNull(); // next pair
  });

  it('a split pair drops each orb to its own column floor', () => {
    const s = createChainState(createRng(1));
    s.board = board(['......', '..9...'.replace('9', '3')]);
    run(s, 0.6);
    rotate(s, 1); // horizontal: satellite to the right
    const g = ghost(s);
    expect(g.find((o) => o.col === SPAWN_COL)!.row).toBe(ROWS - 2); // on top of the orb below
    expect(g.find((o) => o.col === SPAWN_COL + 1)!.row).toBe(ROWS - 1);
    hardDrop(s);
    run(s, 0.4);
    expect(s.board[idx(SPAWN_COL + 1, ROWS - 1)]).not.toBe(0);
  });
});

describe('glow chain scoring', () => {
  it('pops a group and scores 10 per orb', () => {
    const s = createChainState(createRng(1));
    s.board = board(['111...']);
    s.pair = { col: 3, row: 0, rot: 0, a: 1, b: 2 };
    hardDrop(s);
    const before = s.score;
    const events = run(s, 1.5);
    expect(events).toContain('pop');
    expect(s.score - before).toBe(4 * POINTS_PER_ORB);
    expect(s.board.filter(Boolean)).toHaveLength(1); // the other orb stays
  });

  it('chains multiply: the second pop scores ×4', () => {
    const s = createChainState(createRng(1));
    // Popping the 1s lets the 2 on top fall next to three more 2s.
    s.board = board(['2.....', '1.....', '1222..', '1.....']);
    s.pair = { col: 1, row: 0, rot: 0, a: 1, b: 3 };
    // Landing the pivot (1) at (1, ROWS-4)... place directly instead.
    s.pair = null;
    s.board[idx(1, ROWS - 1)] = 1;
    s.phase = 'settle';
    s.phaseT = 0;
    s.falls = [];
    const before = s.score;
    const events = run(s, 3);
    expect(events).toContain('pop');
    expect(events).toContain('chain');
    expect(s.bestChain).toBe(2);
    expect(s.score - before).toBe(4 * POINTS_PER_ORB * 1 + 4 * POINTS_PER_ORB * 4);
  });

  it('ends when the entry cell is blocked', () => {
    const s = createChainState(createRng(1));
    for (let r = 0; r < ROWS; r++) s.board[idx(SPAWN_COL, r)] = (r % 2) + 1;
    s.pair = { col: 0, row: 0, rot: 0, a: 3, b: 4 };
    s.board[idx(0, ROWS - 1)] = 0;
    hardDrop(s);
    expect(run(s, 1)).toContain('over');
    expect(s.phase).toBe('over');
  });

  it('hard mode uses five colours', () => {
    const s = createChainState(createRng(5), 'hard');
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      hardDrop(s);
      run(s, 0.6);
      s.board.fill(0);
      seen.add(s.next[0]);
      seen.add(s.next[1]);
    }
    expect(seen.size).toBe(5);
  });
});
