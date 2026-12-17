import { describe, expect, it } from 'vitest';
import { create, LEVELS, nextDay, NOTCH, plan, result, setGate, stored } from './logic';
import { STRINGS } from './strings';

describe('floodgate', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('river %i has a perfect season, but not with the gates left alone', (n) => {
    expect(plan(n - 1, 8000).stars).toBe(3);
    let easy = 0;
    for (const g of [0, 1, 2, 3, 4]) {
      const s = create(n - 1);
      s.gate = s.places.map((p) => (p.kind === 'dam' ? g : 0));
      while (!result(s)) nextDay(s);
      easy += result(s)!.won ? 1 : 0;
    }
    expect(easy).toBeLessThanOrEqual(n <= 2 ? 1 : 0);
  }, 30_000);
  it('keeps every drop: in the dams, on its way, or out to sea', () => {
    const s = create(1);
    s.rain = s.rain.map(() => 0);
    const start = stored(s);
    s.gate[0] = 2;
    nextDay(s);
    expect(stored(s)).toBe(start - 2 * NOTCH);
    expect(s.coming[1]).toBe(2 * NOTCH);
    nextDay(s);
    expect(s.water[1]).toBe(2 * NOTCH);
    expect(s.harm).toBe(0);
  });
  it('spills over a full dam and counts the damage', () => {
    const s = create(0);
    s.gate[0] = 0;
    s.water[0] = s.places[0]!.size;
    s.rain[0] = 20;
    nextDay(s);
    expect(s.news[0]).toMatchObject({ at: 0, n: 20, spill: true });
    expect(s.harm).toBe(10);
    expect(result(s)!.won).toBe(false);
  });
  it('keeps the gates within reach', () => {
    const s = create(0);
    s.gate[0] = 4;
    expect(setGate(s, 0, 1)).toBe(false);
    expect(setGate(s, 1, 1)).toBe(false);
    expect(setGate(s, 0, -1)).toBe(true);
  });
});
