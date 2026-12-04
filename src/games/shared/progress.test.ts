import { describe, expect, it } from 'vitest';
import { createTally, PROGRESS_WORDS, recentAverage, skillLine, skills, slowest, weakest } from './progress';

const en = PROGRESS_WORDS.en;
const es = PROGRESS_WORDS.es;

describe('progress helpers', () => {
  it('tallies answers and time per topic, and adds up runs', () => {
    const a = createTally();
    a.answer('x7', true, 2.04);
    a.answer('x7', false, 4);
    a.answer('x2', true, 0.8);
    expect(a.stats).toEqual({ 'ok:x7': 1, 'miss:x7': 1, 't:x7': 60, 'ok:x2': 1, 't:x2': 8 });
    const b = createTally();
    b.answer('x7', true, 3);
    b.add('correct', 9);
    const list = skills([{ stats: a.stats }, { stats: b.stats }], 2);
    expect(list).toEqual([{ topic: 'x7', tries: 3, rate: 2 / 3, secs: 3 }]);
  });

  it('ranks weakest and slowest topics', () => {
    const list = [
      { topic: 'a', tries: 10, rate: 0.5, secs: 1 },
      { topic: 'b', tries: 10, rate: 0.95, secs: 3 },
      { topic: 'c', tries: 10, rate: 0.7, secs: 2 },
      { topic: 'd', tries: 10, rate: 1, secs: null },
    ];
    expect(weakest(list).map((s) => s.topic)).toEqual(['a', 'c']);
    expect(slowest(list).map((s) => s.topic)).toEqual(['b', 'c']);
  });

  it('says what to practise, else what is slow, else what is going well', () => {
    const name = (t: string) => `the ${t.slice(1)}s`;
    expect(skillLine([{ topic: 'x7', tries: 8, rate: 0.5, secs: 2 }], en, name)).toBe('Worth practising: the 7s (50% right).');
    const fine = [
      { topic: 'x7', tries: 8, rate: 1, secs: 2.5 },
      { topic: 'x8', tries: 8, rate: 0.9, secs: 3.25 },
    ];
    expect(skillLine(fine, en, name)).toBe('Takes you longest: the 8s (3.3 s each) and the 7s (2.5 s each).');
    expect(skillLine(fine, es, (t) => `la tabla del ${t.slice(1)}`)).toBe(
      'Lo que más tiempo te lleva: la tabla del 8 (3,3 s cada una) y la tabla del 7 (2,5 s cada una).',
    );
    expect(skillLine([{ topic: 'x', tries: 5, rate: 1, secs: null }], en, (t) => t)).toBe('Going well: x.');
    expect(skillLine([], en, (t) => t)).toBeNull();
  });

  it('compares a result with the recent average', () => {
    expect(recentAverage([])).toBeNull();
    expect(recentAverage([1, 100, 10, 20, 30, 40, 50])).toBe(30);
    expect(en.compare('Right answers', 24, null)).toBe('Right answers: 24. Play again to start seeing your trend.');
    expect(en.compare('Right answers', 24, 21)).toBe('Right answers: 24, up on your recent average of 21.');
    expect(en.compare('Right answers', 18, 21)).toBe('Right answers: 18 (your recent average is 21).');
    expect(es.compare('Aciertos', 21, 21)).toBe('Aciertos: 21, igual que tu media reciente.');
  });
});
