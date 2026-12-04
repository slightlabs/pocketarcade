import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  CELLS,
  count,
  CPU,
  createBloomState,
  EMPTY,
  emptyCells,
  finalScore,
  grow,
  plant,
  preview,
  ROCK,
  SIZE,
  undo,
  YOU,
  type BloomState,
  type Cell,
} from './logic';

const at = (c: number, r: number) => r * SIZE + c;
const blank = (): Cell[] => new Array<Cell>(CELLS).fill(EMPTY);

/** Plays you with a simple strategy: the seed that gains most if the computer did nothing. */
function greedy(s: BloomState, rng: () => number): number {
  let best = -1;
  let bestV = -Infinity;
  for (const i of emptyCells(s.board)) {
    const v = count(preview(s.board, i), YOU) - count(preview(s.board, i), CPU) + rng() * 0.5;
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  }
  return best;
}

function playOut(s: BloomState, pick: (s: BloomState) => number, rng: () => number) {
  for (let guard = 0; guard < 60 && !s.done; guard++) plant(s, pick(s), rng);
  return { you: count(s.board, YOU), cpu: count(s.board, CPU), rounds: s.round - 1, done: s.done };
}

describe('Bloom', () => {
  it('empty soil blooms with 3+ neighbours of a colour that outnumber the other', () => {
    const b = blank();
    b[at(0, 0)] = YOU;
    b[at(1, 0)] = YOU;
    b[at(2, 0)] = YOU;
    const g = grow(b);
    expect(g[at(1, 1)]).toBe(YOU);
    // A tie does nothing.
    b[at(0, 2)] = CPU;
    b[at(1, 2)] = CPU;
    b[at(2, 2)] = CPU;
    expect(grow(b)[at(1, 1)]).toBe(EMPTY);
  });

  it('a flower turns only when 4+ rivals outnumber its own by 2', () => {
    const b = blank();
    const mid = at(3, 3);
    b[mid] = YOU;
    for (const [c, r] of [
      [2, 2],
      [3, 2],
      [4, 2],
    ] as const)
      b[at(c, r)] = CPU;
    expect(grow(b)[mid]).toBe(YOU); // only 3 rivals
    b[at(2, 3)] = CPU;
    expect(grow(b)[mid]).toBe(CPU); // 4 rivals vs 0 friends
    b[at(4, 4)] = YOU;
    b[at(3, 4)] = YOU;
    expect(grow(b)[mid]).toBe(CPU); // 4 rivals vs 2 friends: still outnumbered by 2
    b[at(2, 4)] = YOU;
    expect(grow(b)[mid]).toBe(YOU); // 4 vs 3: friends protect it
  });

  it('rocks are placed symmetrically and never grow', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createBloomState(createRng(seed));
      const rocks = s.board.flatMap((v, i) => (v === ROCK ? [i] : []));
      expect(rocks).toHaveLength(3);
      for (const i of rocks) expect(s.board[CELLS - 1 - i]).toBe(ROCK);
    }
    const b = blank();
    b[at(3, 3)] = ROCK;
    for (const [c, r] of [
      [2, 2],
      [3, 2],
      [4, 2],
      [2, 3],
    ] as const)
      b[at(c, r)] = YOU;
    expect(grow(b)[at(3, 3)]).toBe(ROCK);
  });

  it('planting: you, then the computer, then growth; occupied cells are refused; undo goes back', () => {
    const rng = createRng(3);
    const s = createBloomState(rng);
    const start = s.board.slice();
    const i = emptyCells(s.board)[0]!;
    expect(plant(s, i, rng)).toBe(true);
    expect(s.planted).toHaveLength(2);
    expect(s.board[i]).toBe(YOU);
    expect(count(s.board, CPU)).toBeGreaterThanOrEqual(1);
    expect(s.round).toBe(2);
    expect(plant(s, i, rng)).toBe(false);
    expect(undo(s)).toBe(true);
    expect(s.board).toEqual(start);
    expect(s.round).toBe(1);
  });

  it('every game ends with a full garden', { timeout: 30_000 }, () => {
    for (let seed = 1; seed <= 10; seed++) {
      const rng = createRng(seed);
      const s = createBloomState(rng, 'normal');
      const r = playOut(s, (st) => emptyCells(st.board)[Math.floor(rng() * emptyCells(st.board).length)]!, rng);
      expect(r.done).toBe(true);
      expect(emptyCells(s.board)).toHaveLength(0);
      expect(r.rounds).toBeLessThanOrEqual(23);
    }
  });

  it('harder levels play better against the same player', { timeout: 30_000 }, () => {
    const wins = { easy: 0, normal: 0, hard: 0 };
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let seed = 1; seed <= 12; seed++) {
        const rng = createRng(seed);
        const r = playOut(createBloomState(rng, d), (st) => greedy(st, rng), rng);
        if (r.you > r.cpu) wins[d]++;
      }
    expect(wins.easy).toBeGreaterThan(wins.normal);
    expect(wins.normal).toBeGreaterThanOrEqual(wins.hard);
    expect(wins.easy).toBeGreaterThanOrEqual(4);
  });

  it('scores cells, plus a bonus for winning', () => {
    const rng = createRng(1);
    const s = createBloomState(rng, 'easy');
    s.board = s.board.map((v) => (v === ROCK ? ROCK : YOU)) as Cell[];
    s.done = true;
    expect(finalScore(s)).toBe(46 * 10 + 200 + 46 * 20);
  });
});
