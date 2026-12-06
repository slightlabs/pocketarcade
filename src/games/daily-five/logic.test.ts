import { describe, expect, it } from 'vitest';
import {
  createFiveState,
  dailyAnswer,
  dayNumber,
  eraseLetter,
  letterMarks,
  markGuess,
  shareGrid,
  submitGuess,
  typeLetter,
  unpack,
} from './logic';
import { ANSWERS, EXTRA } from '../shared/words-en5';
import { STRINGS } from './strings';

const any = () => true;
const enter = (s: ReturnType<typeof createFiveState>, word: string, isWord = any) => {
  for (const c of word) typeLetter(s, c);
  return submitGuess(s, isWord);
};

describe('daily five', () => {
  it('marks hits, near letters and misses', () => {
    expect(markGuess('CRANE', 'CRANE')).toEqual(['hit', 'hit', 'hit', 'hit', 'hit']);
    expect(markGuess('NACRE', 'CRANE')).toEqual(['near', 'near', 'near', 'near', 'hit']);
    expect(markGuess('BLIMP', 'CRANE')).toEqual(['miss', 'miss', 'miss', 'miss', 'miss']);
  });

  it('only marks repeated letters as often as the answer has them, hits first', () => {
    // One E in the answer: the hit wins, the other E is a miss.
    expect(markGuess('EERIE', 'THREE').filter((m) => m !== 'miss').length).toBe(3);
    expect(markGuess('SPEED', 'ABIDE')).toEqual(['miss', 'miss', 'near', 'miss', 'near']);
    expect(markGuess('LLAMA', 'HELLO')).toEqual(['near', 'near', 'miss', 'miss', 'miss']);
    expect(markGuess('APPLE', 'PAPER')).toEqual(['near', 'near', 'hit', 'miss', 'near']);
  });

  it('types, erases and refuses short or unknown words', () => {
    const s = createFiveState('CRANE');
    expect(typeLetter(s, 'a')).toBe(false);
    'ABCDEF'.split('').forEach((c) => typeLetter(s, c));
    expect(s.current).toBe('ABCDE');
    eraseLetter(s);
    expect(submitGuess(s, any)).toEqual({ ok: false, reason: 'short' });
    typeLetter(s, 'X');
    expect(submitGuess(s, () => false)).toEqual({ ok: false, reason: 'unknown' });
    expect(s.guesses).toHaveLength(0);
  });

  it('scores 100 per guess left plus 100 for a win', () => {
    const s = createFiveState('CRANE');
    enter(s, 'BLIMP');
    enter(s, 'CRATE');
    expect(enter(s, 'CRANE').ok).toBe(true);
    expect(s.won).toBe(true);
    expect(s.score).toBe(400);
    expect(enter(s, 'CRANE')).toEqual({ ok: false, reason: 'over' });
  });

  it('loses after six wrong guesses with no points', () => {
    const s = createFiveState('CRANE');
    for (let i = 0; i < 6; i++) enter(s, 'BLIMP');
    expect(s.lost).toBe(true);
    expect(s.score).toBe(0);
    expect(shareGrid(s).split('\n')).toHaveLength(6);
  });

  it('keeps the best mark for each keyboard letter', () => {
    const s = createFiveState('CRANE');
    enter(s, 'NACRE');
    enter(s, 'CRONY');
    const m = letterMarks(s);
    expect(m.get('C')).toBe('hit');
    expect(m.get('N')).toBe('hit');
    expect(m.get('A')).toBe('near');
    expect(m.get('O')).toBe('miss');
  });

  it('has a clean word list and a different answer each day', () => {
    const answers = unpack(ANSWERS);
    expect(answers.length).toBeGreaterThan(600);
    expect(new Set(answers).size).toBe(answers.length);
    expect(answers.every((w) => /^[A-Z]{5}$/.test(w))).toBe(true);
    expect(EXTRA.length % 5).toBe(0);
    const es = unpack(STRINGS.es.answers!);
    expect(es.every((w) => /^[A-Z]{5}$/.test(w))).toBe(true);

    expect(dayNumber('2026-01-01')).toBe(0);
    expect(dayNumber('2027-01-01')).toBe(365);
    const year = new Set<string>();
    for (let d = 0; d < 365; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
      year.add(dailyAnswer(answers, day));
    }
    expect(year.size).toBe(365);
    expect(dailyAnswer(answers, '2026-12-06')).toBe(dailyAnswer(answers, '2026-12-06'));
  });
});
