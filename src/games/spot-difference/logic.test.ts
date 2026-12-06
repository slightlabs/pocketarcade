import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { ASPECT, BASE, DIFFS, diffAt, generate, points } from './logic';

describe('spot the difference', () => {
  it('changes exactly the listed objects', () => {
    const rng = createRng(8);
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const p = generate(level, rng);
      expect(p.diffs).toHaveLength(DIFFS[level]);
      const changed = new Set(p.diffs.map((d) => d.index));
      p.a.forEach((it, i) => {
        if (changed.has(i)) expect(p.b[i]).not.toEqual(it);
        else expect(p.b[i]).toEqual(it);
      });
      for (const d of p.diffs) {
        const b = p.b[d.index];
        if (d.change === 'gone') expect(b).toBeNull();
        else expect(b).not.toBeNull();
      }
    }
  });

  it('keeps objects apart so taps are unambiguous', () => {
    const p = generate('hard', createRng(2));
    for (let i = 0; i < p.a.length; i++)
      for (let j = i + 1; j < p.a.length; j++) {
        const a = p.a[i]!;
        const b = p.a[j]!;
        expect(Math.hypot(a.x - b.x, (a.y - b.y) * ASPECT)).toBeGreaterThan(Math.max(a.size, b.size));
      }
  });

  it('finds a difference by position, once', () => {
    const p = generate('normal', createRng(5));
    const d = p.diffs[0]!;
    const it = p.a[d.index]!;
    const found = new Set<number>();
    expect(diffAt(p, it.x, it.y, found)).toBe(0);
    found.add(0);
    expect(diffAt(p, it.x, it.y, found)).toBe(-1);
    // An unchanged object is not a difference.
    const same = p.a.findIndex((_, i) => !p.diffs.some((x) => x.index === i));
    expect(diffAt(p, p.a[same]!.x, p.a[same]!.y, new Set())).toBe(-1);
  });

  it('scores speed, wrong taps and hints', () => {
    expect(points('easy', 0, 0, 0)).toBe(BASE.easy * 2);
    expect(points('normal', 99999, 2, 1)).toBe(BASE.normal - 20);
  });
});
