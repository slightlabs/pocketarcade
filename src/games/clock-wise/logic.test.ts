import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { addMinutes, digital, handAngles, makeQuestion, QUESTIONS, same, topicsFor } from './logic';
import { STRINGS } from './strings';

const { en, es } = STRINGS;

describe('clock wise', () => {
  it('adds minutes round the clock face', () => {
    expect(addMinutes({ h: 2, m: 40 }, 35)).toEqual({ h: 3, m: 15 });
    expect(addMinutes({ h: 12, m: 50 }, 20)).toEqual({ h: 1, m: 10 });
    expect(addMinutes({ h: 11, m: 30 }, 45)).toEqual({ h: 12, m: 15 });
    expect(addMinutes({ h: 1, m: 5 }, -10)).toEqual({ h: 12, m: 55 });
    expect(digital({ h: 3, m: 5 })).toBe('3:05');
  });

  it('puts the hands where a real clock has them', () => {
    expect(handAngles({ h: 3, m: 0 })).toEqual({ hour: Math.PI / 2, minute: 0 });
    // At half past three the hour hand is halfway to four.
    expect(handAngles({ h: 3, m: 30 }).hour).toBeCloseTo(((3.5 / 12) * Math.PI * 2), 6);
  });

  it('asks fair questions: four different times, one right answer, matching the level', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const rng = createRng(11);
      for (let k = 0; k < 400; k++) {
        const n = k % QUESTIONS;
        const q = makeQuestion(rng, diff, n);
        expect(topicsFor(diff, n)).toContain(q.topic);
        expect(q.options).toHaveLength(4);
        for (const o of q.options) {
          expect(o.h).toBeGreaterThanOrEqual(1);
          expect(o.h).toBeLessThanOrEqual(12);
          expect(o.m).toBeGreaterThanOrEqual(0);
          expect(o.m).toBeLessThan(60);
        }
        expect(new Set(q.options.map(digital)).size).toBe(4);
        const want = q.add ? addMinutes(q.shown, q.add) : q.shown;
        expect(same(q.options[q.answer]!, want)).toBe(true);
        if (q.topic === 'oclock') expect(q.shown.m).toBe(0);
        if (q.topic === 'half') expect(q.shown.m).toBe(30);
        if (q.topic === 'minute') expect(q.shown.m % 5).not.toBe(0);
      }
    }
  });

  it('offers the classic slips as wrong answers', () => {
    const rng = createRng(2);
    let seen = 0;
    for (let k = 0; k < 200; k++) {
      const q = makeQuestion(rng, 'easy', 6);
      if (q.topic !== 'quarter' || q.shown.m !== 45) continue;
      // At a quarter to, the hour hand is nearly on the next hour: that misreading is on offer.
      expect(q.options.some((o) => same(o, addMinutes(q.shown, 60)))).toBe(true);
      seen++;
    }
    expect(seen).toBeGreaterThan(5);
  });

  it('says the time in words in both languages', () => {
    expect(en.words({ h: 3, m: 0 })).toBe('three o’clock');
    expect(en.words({ h: 3, m: 15 })).toBe('quarter past three');
    expect(en.words({ h: 3, m: 45 })).toBe('quarter to four');
    expect(en.words({ h: 12, m: 40 })).toBe('twenty to one');
    expect(en.words({ h: 1, m: 7 })).toBe('7 minutes past one');
    expect(es.words({ h: 1, m: 0 })).toBe('la una en punto');
    expect(es.words({ h: 3, m: 30 })).toBe('las tres y media');
    expect(es.words({ h: 12, m: 45 })).toBe('la una menos cuarto');
    expect(es.words({ h: 3, m: 50 })).toBe('las cuatro menos diez');
    expect(es.words({ h: 6, m: 23 })).toBe('las seis y 23');
  });

  it('explains how to read the clock and count on', () => {
    expect(en.explainRead({ h: 3, m: 45 })).toBe('Short hand: past the 3. Long hand: 45 minutes (at the 9). So 3:45, quarter to four.');
    expect(es.explainRead({ h: 1, m: 20 })).toBe('Aguja corta: pasado el 1. Aguja larga: 20 minutos (en el 4). Es la 1:20: la una y veinte.');
    expect(en.explainElapsed({ h: 2, m: 40 }, 35)).toBe('20 minutes takes 2:40 to 3:00, then 15 more makes 3:15.');
    expect(en.explainElapsed({ h: 2, m: 10 }, 25)).toBe('10 + 25 = 35 minutes, still in the same hour: 2:35.');
    expect(es.elapsed({ h: 1, m: 10 }, 20)).toBe('Es la 1:10. ¿Qué hora será dentro de 20 minutos?');
  });
});

describe('a day out', () => {
  it('every moment asks fair questions in its own hours', async () => {
    const { MOMENTS, MOMENT_QUESTIONS, makeMomentQuestion, addMinutes, same } = await import('./logic');
    const rng = createRng(5);
    MOMENTS.forEach((m, i) => {
      for (let k = 0; k < MOMENT_QUESTIONS * 3; k++) {
        const d = makeMomentQuestion(rng, i, k);
        expect(m.kinds).toContain(d.kind);
        expect(m.topics).toContain(d.q.topic);
        expect(same(d.q.options[d.q.answer]!, addMinutes(d.q.shown, d.q.add))).toBe(true);
        expect(new Set(d.q.options.map((o) => `${o.h}:${o.m}`)).size).toBe(4);
        expect(same(d.target, addMinutes(d.q.shown, d.q.add))).toBe(true);
        expect(d.target.m % d.snap).toBe(0);
        const [a, b] = m.hours;
        const ok = a <= b ? d.q.shown.h >= a && d.q.shown.h <= b : d.q.shown.h >= a || d.q.shown.h <= b;
        expect(ok, `${m.scene} ${d.q.shown.h}`).toBe(true);
      }
    });
  });

  it('dragging the minute hand carries the hour on past 12', async () => {
    const { dragTo, toTotal, fromTotal } = await import('./logic');
    const t = toTotal({ h: 3, m: 50 });
    // Sweep to the 1 (five past): forward 15 minutes into 4 o'clock.
    expect(fromTotal(dragTo(t, (5 / 60) * Math.PI * 2, 5))).toEqual({ h: 4, m: 5 });
    // And back again.
    expect(fromTotal(dragTo(toTotal({ h: 4, m: 5 }), (50 / 60) * Math.PI * 2, 5))).toEqual({ h: 3, m: 50 });
    // Snapping to single minutes.
    expect(fromTotal(dragTo(toTotal({ h: 7, m: 0 }), (13.2 / 60) * Math.PI * 2, 1))).toEqual({ h: 7, m: 13 });
    expect(fromTotal(dragTo(toTotal({ h: 12, m: 0 }), -0.5, 5))).toEqual({ h: 11, m: 55 });
  });
});
