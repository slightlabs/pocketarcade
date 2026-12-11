import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { bandFor, choices, differ, makeGuests, NAMES, starsFor } from './logic';

describe('guest list', () => {
  it('guests are easy to tell apart, with different names and treats', () => {
    for (let level = 0; level < 40; level++) {
      const guests = makeGuests(createRng(level), level);
      expect(guests).toHaveLength(bandFor(level).guests);
      expect(new Set(guests.map((q) => q.name)).size).toBe(guests.length);
      expect(new Set(guests.map((q) => q.treat)).size).toBe(guests.length);
      guests.forEach((a, i) => guests.slice(0, i).forEach((c) => expect(differ(a.look, c.look)).toBeGreaterThan(1)));
    }
    expect([bandFor(0).guests, bandFor(29).guests, bandFor(60).guests]).toEqual([3, 9, 10]);
  });

  it('offers four different answers, one of them right', () => {
    for (let seed = 0; seed < 50; seed++) {
      const c = choices(createRng(seed), 5, [5, 2], NAMES.length);
      expect(new Set(c).size).toBe(4);
      expect(c).toContain(5);
      expect(c).toContain(2);
    }
  });

  it('gives stars by how many were missed', () => {
    expect([0, 1, 2, 3].map((m) => starsFor(m, 3))).toEqual([3, 2, 1, 0]);
    expect([2, 3, 6, 7].map((m) => starsFor(m, 18))).toEqual([2, 1, 1, 0]);
  });
});
