import { describe, expect, it } from 'vitest';
import { area, create, legal, LEVELS, PASS, play, put, think, winner, type State } from './logic';
import { STRINGS } from './strings';

const set = (s: State, rows: string[], turn: 1 | 2 = 1) => {
  s.b = Uint8Array.from(rows.join('').split('').map((c) => '.XO'.indexOf(c)));
  s.turn = turn;
  return s;
};

describe('nine stones', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i can be won by reading further', (n) => {
    const won = [1, 2, 3, 4, 5, 6, 7, 8].some((seed) => {
      const s = create(n - 1, seed);
      for (let k = 0; !s.over; k++) {
        expect(k).toBeLessThan(400);
        expect(play(s, think(s, s.turn === 1 ? s.lv.reads * 2 : s.lv.reads))).toBe(true);
      }
      return winner(s) === 1;
    });
    expect(won).toBe(true);
  }, 120_000);
  it('captures groups, forbids suicide and taking straight back', () => {
    const s = set(create(4, 1), ['.X...', 'X....', '.....', '.....', '.....']);
    // White at the corner would have no free point.
    s.turn = 2;
    expect(legal(s, 0)).toBe(false);
    const t = set(create(4, 1), ['.XO..', 'XO.O.', '.XO..', '.....', '.....']);
    expect(put(t, 7)).toBe(true); // takes the white stone at 6
    expect(t.b[6]).toBe(0);
    expect(t.took[0]).toBe(1);
    expect(legal(t, 6)).toBe(false); // ko
    put(t, 24);
    put(t, 20);
    expect(legal(t, 6)).toBe(true);
  });
  it('counts stones and surrounded points', () => {
    const s = set(create(4, 1), ['..X.O', '.XX.O', 'XX.OO', '...O.', '...O.']);
    const own = area(s);
    expect(own[0]).toBe(1);
    expect(own[24]).toBe(2);
    expect(own[3]).toBe(0);
  });
  it('takes dead stones off before counting', () => {
    const s = set(create(4, 1), ['.X.XO', 'XXXXO', 'OOOOO', '.O.O.', 'X.O.O']);
    play(s, PASS);
    play(s, PASS);
    expect(s.over).toBe(true);
    expect(s.own![20]).toBe(2);
    expect(winner(s)).toBe(2);
    expect(s.score![0] + s.score![1]).toBe(25.5);
  });
  it('wins a capture game at the target', () => {
    const s = set(create(0, 1), ['.....', '.XO..', '..X..', '.....', '.....']);
    s.b[2] = 1;
    play(s, 8);
    expect(winner(s)).toBe(1);
  });
});
