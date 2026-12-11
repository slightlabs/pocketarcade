import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { answerTo, makeJob, ROWS, unitOf } from './logic';

describe('zoo charts', () => {
  it('charts fit, and questions have their answer among the choices', () => {
    for (let level = 0; level < 34; level++)
      for (let i = 0; i < 4; i++)
        for (let seed = 0; seed < 5; seed++) {
          const j = makeJob(createRng(level * 88 + seed * 7 + i), level, i);
          const { chart } = j;
          for (const v of chart.counts) {
            expect(v).toBeGreaterThan(0);
            expect(v).toBeLessThanOrEqual(ROWS * chart.step);
            expect(v % unitOf(chart.step)).toBe(0);
          }
          if (j.mode === 'build') {
            if (j.show === 'tally') expect(Math.max(...chart.counts)).toBeLessThanOrEqual(40);
            continue;
          }
          expect(j.options.filter((v) => v === j.answer)).toHaveLength(1);
          expect(new Set(j.options).size).toBe(j.options.length);
          expect(j.options.length).toBeGreaterThan(2);
          expect(answerTo(chart, j.q)).toBe(j.answer);
        }
  });
});
