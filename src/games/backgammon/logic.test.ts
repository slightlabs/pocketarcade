import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  BAR,
  BLACK,
  OFF,
  WHITE,
  WIN_POINTS,
  allPlays,
  applyStep,
  bestPlay,
  contact,
  count,
  diceFor,
  legalSteps,
  newState,
  pips,
  winPoints,
  winner,
  type State,
} from './logic';

/** Empty board; `white`/`black` map White's point numbers to counts. */
const board = (white: Record<number, number>, black: Record<number, number>, turn = WHITE): State => {
  const st = newState();
  st.pts.fill(0);
  for (const [a, n] of Object.entries(white)) st.pts[Number(a) - 1] = n;
  for (const [a, n] of Object.entries(black)) st.pts[Number(a) - 1] = -n;
  const on = (r: Record<number, number>) => Object.values(r).reduce((x, y) => x + y, 0);
  st.off = [15 - on(white), 15 - on(black)];
  st.turn = turn;
  return st;
};

describe('backgammon', () => {
  it('starts with fifteen checkers each and 167 pips', () => {
    const st = newState();
    expect(pips(st, WHITE)).toBe(167);
    expect(pips(st, BLACK)).toBe(167);
    expect(count(st, WHITE, 6)).toBe(5);
    expect(count(st, BLACK, 6)).toBe(5);
    expect(contact(st)).toBe(true);
  });

  it('blocks made points and hits blots', () => {
    // White on 10 rolls a 4: Black's point 6 (White 6 → Black's 19) is open,
    // but White's point 6 is held by two Black checkers.
    const st = board({ 10: 1, 9: 1 }, { 6: 2, 5: 1 });
    const steps = legalSteps(st, [4]);
    expect(steps.find((m) => m.from === 10)).toBeUndefined();
    const hit = steps.find((m) => m.from === 9)!;
    expect(hit).toMatchObject({ to: 5, hit: true });
    applyStep(st, hit);
    expect(st.bar[BLACK]).toBe(1);
    expect(count(st, WHITE, 5)).toBe(1);
  });

  it('must enter from the bar first, and can be shut out', () => {
    const st = board({ 13: 2 }, { 1: 13 });
    st.bar[WHITE] = 1;
    st.pts[12] = 1;
    expect(legalSteps(st, [3, 5]).every((m) => m.from === BAR)).toBe(true);
    // Black holds White's entry points 19–24 (Black's 1–6): no moves.
    const shut = board({ 13: 14 }, { 19: 2, 20: 2, 21: 2, 22: 2, 23: 2, 24: 2 });
    shut.bar[WHITE] = 1;
    expect(legalSteps(shut, [1, 6])).toEqual([]);
  });

  it('uses both dice when it can, and the larger die when only one fits', () => {
    // White on 8 with 6-1: 8→2 then 2→1, or 8→7→1; never just one die.
    const st = board({ 8: 1, 24: 1 }, { 12: 2 });
    for (const pl of allPlays(st, [6, 1])) expect(pl.steps).toHaveLength(2);
    // Only one die can be played: 6 from 24 lands on 18 (open) but then 1 is
    // blocked; 1 from 24 → 23 is open but then 6 → 17 is blocked.
    const one = board({ 24: 1 }, { 17: 2, 23: 0, 18: 0, 1: 13 });
    one.pts[16] = -2; // Black holds White's 17
    one.pts[0] = -13;
    const plays = allPlays(one, [6, 1]);
    expect(plays.every((p) => p.steps.length === 1)).toBe(true);
    expect(plays.map((p) => p.steps[0]!.die)).toEqual([6]);
  });

  it('plays four moves on doubles', () => {
    const st = newState();
    const plays = allPlays(st, diceFor(3, 3));
    expect(plays.every((p) => p.steps.length === 4)).toBe(true);
  });

  it('bears off only with everyone home, with bigger dice from the top point', () => {
    const away = board({ 7: 1, 3: 2 }, { 20: 2 });
    expect(legalSteps(away, [3]).some((m) => m.to === OFF)).toBe(false);
    const home = board({ 4: 1, 2: 2 }, { 20: 2 });
    // A 6 bears off the highest checker (on 4); a 3 can't bear off from 2
    // while a checker sits on 4, but moves 4 → 1.
    expect(legalSteps(home, [6]).map((m) => [m.from, m.to])).toEqual([[4, OFF]]);
    expect(legalSteps(home, [3]).map((m) => [m.from, m.to])).toEqual([[4, 1]]);
  });

  it('scores single games, gammons and backgammons', () => {
    const won = board({}, { 22: 15 });
    expect(winner(won)).toBe(WHITE);
    expect(winPoints(won, WHITE, 'easy')).toBe(WIN_POINTS.easy * 2);
    const bg = board({}, { 3: 1, 22: 14 });
    expect(winPoints(bg, WHITE, 'normal')).toBe(WIN_POINTS.normal * 3);
    const single = board({}, { 22: 10 });
    expect(winPoints(single, WHITE, 'hard')).toBe(WIN_POINTS.hard);
  });

  it('the computer hits a blot and makes points; self-play finishes legally', () => {
    const st = newState();
    st.turn = BLACK;
    const steps = bestPlay(st, [3, 1], 'hard', createRng(1));
    // The classic 3-1: make Black's 5-point (8→5, 6→5).
    expect(steps.map((m) => [m.from, m.to]).sort()).toEqual(
      [
        [6, 5],
        [8, 5],
      ].sort(),
    );

    const g = newState();
    const rng = createRng(9);
    for (let turn = 0; turn < 400 && winner(g) === null; turn++) {
      const a = 1 + Math.floor(rng() * 6);
      const b = 1 + Math.floor(rng() * 6);
      for (const m of bestPlay(g, diceFor(a, b), turn % 2 ? 'normal' : 'easy', rng)) applyStep(g, m);
      expect(g.pts.reduce((n, v) => n + Math.abs(v), 0) + g.bar[0] + g.bar[1] + g.off[0] + g.off[1]).toBe(30);
      g.turn = g.turn === WHITE ? BLACK : WHITE;
    }
    expect(winner(g)).not.toBeNull();
  });
});
