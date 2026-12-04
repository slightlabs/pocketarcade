import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  createMahjongState,
  findPair,
  isFree,
  MAX_SHUFFLES,
  positions,
  shuffle,
  tap,
  timeBonus,
  undo,
  takeHint,
  type MahjongState,
} from './logic';

const replay = (s: MahjongState) => {
  for (const [a, b] of s.solution.slice()) {
    expect(tap(s, a)).toBe('select');
    expect(['match', 'won']).toContain(tap(s, b));
  }
};

describe('mahjong layouts', () => {
  it('have tile counts that pair up: 72, 108 and 136', () => {
    expect(positions('easy')).toHaveLength(72);
    expect(positions('normal')).toHaveLength(108);
    expect(positions('hard')).toHaveLength(136);
  });

  it('every kind appears four times', () => {
    const s = createMahjongState(createRng(4), 'hard');
    const counts = new Map<number, number>();
    for (const t of s.tiles) counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
    expect(counts.size).toBe(34);
    expect([...counts.values()].every((n) => n === 4)).toBe(true);
  });
});

describe('mahjong rules', () => {
  it('a tile is free with nothing on top and one side open', () => {
    const s = createMahjongState(createRng(4), 'easy');
    const base = s.tiles.filter((t) => t.z === 0);
    const top = s.tiles.filter((t) => t.z === 2);
    expect(top.every((t) => isFree(s.tiles, t))).toBe(true);
    // A base tile in the middle of a row is blocked on both sides.
    const mid = base.find((t) => base.some((o) => o.x === t.x - 2 && o.y === t.y) && base.some((o) => o.x === t.x + 2 && o.y === t.y))!;
    expect(isFree(s.tiles, mid)).toBe(false);
  });

  it('every deal can be cleared', () => {
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let seed = 1; seed <= 5; seed++) {
        const s = createMahjongState(createRng(seed), d);
        replay(s);
        expect(s.won).toBe(true);
        expect(s.score).toBeGreaterThan(timeBonus(s));
      }
  });

  it('matching needs the same kind; blocked tiles refuse', () => {
    const s = createMahjongState(createRng(4), 'easy');
    const blocked = s.tiles.find((t) => !isFree(s.tiles, t))!;
    expect(tap(s, blocked.id)).toBe('blocked');
    const [a, b] = findPair(s)!;
    const other = s.tiles.find((t) => isFree(s.tiles, t) && t.kind !== a.kind)!;
    tap(s, a.id);
    expect(tap(s, other.id)).toBe('select');
    tap(s, a.id);
    expect(tap(s, b.id)).toBe('match');
    expect(s.score).toBe(10);
  });

  it('quick matches build a combo; undo takes the points back', () => {
    const s = createMahjongState(createRng(4), 'easy');
    const [a1, b1] = s.solution[0]!;
    const [a2, b2] = s.solution[1]!;
    tap(s, a1!);
    tap(s, b1!);
    tap(s, a2!);
    tap(s, b2!);
    expect(s.combo).toBe(2);
    expect(s.score).toBe(30);
    undo(s);
    expect(s.score).toBe(10);
    expect(s.tiles[a2!]!.gone).toBe(false);
  });

  it('hints show a pair and cost points; shuffles keep it solvable and are limited', () => {
    const s = createMahjongState(createRng(4), 'normal');
    s.score = 100;
    expect(takeHint(s)).not.toBeNull();
    expect(s.score).toBe(80);
    tap(s, s.solution[0]![0]);
    tap(s, s.solution[0]![1]);
    for (let k = 0; k < MAX_SHUFFLES; k++) expect(shuffle(s)).toBe(true);
    expect(shuffle(s)).toBe(false);
    replay(s);
    expect(s.won).toBe(true);
  });
});
