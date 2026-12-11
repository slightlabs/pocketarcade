import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, fair, lost, over, send, start, starsFor } from './logic';

describe('switchback', () => {
  it('a quick switcher always gets three stars', () => {
    for (let level = 0; level < 36; level++) {
      const rng = createRng(level * 7 + 2);
      let s = start(rng, level);
      let maybe = s.b.features > 0 ? Array.from({ length: s.b.features }, (_, i) => i) : [];
      let n = 0;
      while (!over(s) && n++ < 400) {
        const rule = maybe[0]!;
        const r = send(rng, s, s.wagon[rule]!);
        if (!r.ok) {
          // The rule isn't this one: if it was, it has changed to one of the others.
          maybe = maybe.length > 1 ? maybe.slice(1) : Array.from({ length: s.b.features }, (_, i) => i).filter((q) => q !== rule);
        } else maybe = [rule];
        s = r.s;
      }
      expect(over(s), `level ${level}`).toBe(true);
      expect(starsFor(s.wrong, s.b)).toBe(3);
    }
  });

  it('every wagon points each rule at a different track', () => {
    for (let level = 0; level < 30; level++) {
      const s = start(createRng(level), level);
      expect(new Set(s.wagon).size).toBe(bandFor(level).features);
    }
  });

  it('guessing for ever loses', () => {
    const s = start(createRng(1), 8);
    expect(lost({ ...s, wrong: fair(s.b) })).toBe(false);
    expect(lost({ ...s, wrong: fair(s.b) * 3 + 3 })).toBe(true);
  });
});
