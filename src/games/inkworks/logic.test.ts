import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, count, FULL, ink, MACHINES, makePuzzle, run, solved } from './logic';

describe('inkworks', () => {
  it('machines do what they say', () => {
    const p = 0b00000_00000_00100_00110_00001; // an odd shape
    expect(run(['turn', 'turn', 'turn', 'turn'], p)).toBe(p);
    for (const m of ['mirror', 'flip', 'negative'] as const) expect(run([m, m], p)).toBe(p);
    expect(run(['slide', 'slide', 'slide', 'slide', 'slide'], p)).toBe(p);
    expect(MACHINES.turn(1)).toBe(1 << 4); // top left goes to top right
    expect(MACHINES.drop(1)).toBe(1 << 20);
    expect(ink(MACHINES.grow(1 << 12))).toBe(5);
    expect(ink(MACHINES.hollow(FULL))).toBe(16);
  });

  it('every level has few right answers, and its own is one', () => {
    for (let level = 0; level < 32; level++) {
      const p = makePuzzle(createRng(level * 7 + 1), level);
      expect(solved(p, p.answer)).toBe(true);
      expect(p.tray).toHaveLength(bandFor(level).tray);
      expect(count(p)).toBeGreaterThan(0);
      expect(count(p)).toBeLessThan(5);
    }
  }, 30_000);
});
