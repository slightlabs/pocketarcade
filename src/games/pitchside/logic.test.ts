import { describe, expect, it } from 'vitest';
import { autoSwitch, CLUBS, createMatch, createSeason, finishRound, makeFixtures, myFixture, passTarget, position, PH, secondHalf, simScore, standings, step, teamFor, train, type Team } from './logic';

const team = (v: number): Team => ({ name: 'x', col: '#000', col2: '#fff', stats: { pace: v, shot: v, pass: v, tackle: v, keeper: v } });
const play = (a: number, b: number, seed: number) => {
  const m = createMatch(team(a), team(b), seed);
  for (let f = 0; f < 60 * 400 && m.phase !== 'full'; f++) {
    if (m.phase === 'halftime') secondHalf(m);
    step(m, 1 / 60, null);
  }
  return m;
};

describe('Pitchside', () => {
  it('a double round robin: everyone meets everyone twice, home and away', () => {
    const fx = makeFixtures(8);
    expect(fx).toHaveLength(14);
    const seen = new Map<string, number>();
    for (const round of fx) {
      const inRound = round.flat();
      expect(new Set(inRound).size).toBe(8);
      for (const [a, b] of round) seen.set(`${a}-${b}`, (seen.get(`${a}-${b}`) ?? 0) + 1);
    }
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (a !== b) expect(seen.get(`${a}-${b}`)).toBe(1);
  });

  it('your season opens against the weakest club', () => {
    const s = createSeason(4, 'normal');
    expect(myFixture(s).vs).toBe(1);
  });

  it('matches kick off, run two halves and end at full time', () => {
    const m = play(5, 5, 7);
    expect(m.phase).toBe('full');
    expect(m.half).toBe(2);
    expect(m.score[0] + m.score[1]).toBeGreaterThanOrEqual(0);
    expect(m.shots[0] + m.shots[1]).toBeGreaterThan(0);
  });

  it('better squads win more often', () => {
    let strong = 0;
    let weak = 0;
    for (let k = 0; k < 8; k++) {
      const m = play(8, 4, k * 31 + 1);
      strong += m.score[0];
      weak += m.score[1];
    }
    expect(strong).toBeGreaterThan(weak);
  });

  it('a shot into the goal mouth scores', () => {
    const m = createMatch(team(5), team(5), 1);
    m.phase = 'play';
    m.pause = 0;
    for (const p of m.players) if (p.n === 0) p.x = 10; // keepers away
    m.ball = { x: 160, y: 30, vx: 0, vy: -400, z: 0, owner: -1, last: 0 };
    const ev = step(m, 0.1, null);
    expect(ev.some((e) => e.t === 'goal' && e.team === 0)).toBe(true);
    expect(m.score).toEqual([1, 0]);
  });

  it('the human controls the player nearest the ball, and passes go to a teammate', () => {
    const m = createMatch(team(5), team(5), 2);
    m.ball.x = m.players[1]!.x;
    m.ball.y = m.players[1]!.y - 12;
    autoSwitch(m);
    expect(m.control).toBe(1);
    m.ball.owner = 1;
    const t = passTarget(m, 1, 0, -1);
    expect(t).toBeGreaterThan(0);
    expect(m.players[t]!.team).toBe(0);
    expect(m.players[t]!.y).toBeLessThan(PH);
  });

  it('results fill the table, give training points and advance the season', () => {
    const s = createSeason(4, 'normal');
    finishRound(s, [3, 1]);
    expect(s.table[0]).toMatchObject({ p: 1, w: 1, pts: 3, gf: 3, ga: 1 });
    expect(s.table.reduce((a, r) => a + r.p, 0)).toBe(8);
    expect(s.points).toBe(5);
    expect(s.round).toBe(1);
    expect(train(s, 'pace')).toBe(true);
    expect(s.stats.pace).toBe(6);
    expect(teamFor(s, 0).stats.pace).toBe(6);
    expect(standings(s)).toHaveLength(CLUBS.length);
    expect(position(s)).toBeLessThanOrEqual(4);
  });

  it('a whole season ends after fourteen matchdays', () => {
    const s = createSeason(9, 'hard');
    for (let r = 0; r < 14; r++) finishRound(s, simScore(s, 0, myFixture(s).vs));
    expect(s.phase).toBe('done');
    expect(s.table.every((row) => row.p === 14)).toBe(true);
  });
});
