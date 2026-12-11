import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { makeJob, unit } from './logic';

describe('measure up', () => {
  it('every amount is on the scale and can be reached', () => {
    const tools = new Set<string>();
    for (let level = 0; level < 34; level++)
      for (let seed = 0; seed < 12; seed++) {
        const j = makeJob(createRng(level * 14 + seed), level, seed % 4);
        tools.add(j.tool);
        expect(j.ask).toBeGreaterThan(0);
        expect(j.from + j.ask).toBeLessThanOrEqual(j.max);
        expect(j.ask % j.step).toBe(0);
        expect(j.label % j.tick).toBe(0);
        expect(unit(j)).toBeTruthy();
      }
    expect(tools.size).toBe(4);
  });
});
