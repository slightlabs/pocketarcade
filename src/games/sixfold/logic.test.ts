import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { GAMES, TIMED } from './skills';
import { levelOf, overall, planRun, profile, SKILLS, weakest } from './logic';

describe('sixfold', () => {
  it('gives each skill one puzzle per round', () => {
    const steps = planRun(createRng(5), 2);
    expect(steps).toHaveLength(12);
    expect(new Set(steps.slice(0, 6).map((s) => s.skill)).size).toBe(6);
    expect(steps.slice(6).every((s) => s.round === 1)).toBe(true);
  });

  it('sets the second puzzle by the first', () => {
    const steps = planRun(createRng(5), 2);
    const high = Array(6).fill(3);
    const low = Array(6).fill(0);
    expect(levelOf(steps, high, 8)).toBe(20);
    expect(levelOf(steps, low, 8)).toBe(1);
  });

  it('every skill still has a game without the timed ones', () => {
    for (const k of SKILLS) expect(GAMES[k].some((q) => !TIMED.has(q.id)), k).toBe(true);
    const ids = SKILLS.flatMap((k) => GAMES[k].map((q) => q.id));
    for (const id of TIMED) expect(ids).toContain(id);
    expect(ids).toHaveLength(24);
  });

  it('scores from 0 to 100', () => {
    const steps = planRun(createRng(9), 2);
    expect(profile(steps, Array(12).fill(3))).toEqual(SKILLS.map(() => 100));
    expect(overall(profile(steps, Array(12).fill(0)))).toBe(0);
    expect(profile(steps, [3]).filter((v) => v !== null)).toHaveLength(0);
    expect(weakest([50, 20, 90, 30, 20, 80])).toBe(1);
  });
});
