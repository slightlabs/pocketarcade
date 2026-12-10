import { describe, expect, it } from 'vitest';
import { BAT_R, CAVERNS, CRASH, HEAL_EVERY, HEARTS, makeCave, newCareer, newRun, ping, PING_CD, settle, starsFor, step, wallsAt } from './logic';

describe('Echowing', () => {
  it('builds the same caves every time, always wide enough to fly through', () => {
    expect(makeCave(5, 'normal')).toEqual(makeCave(5, 'normal'));
    for (let i = 0; i < CAVERNS; i += 5) {
      const cave = makeCave(i, 'hard');
      for (let y = -cave.height; y < 0; y += 10) {
        const w = wallsAt(cave, y);
        expect(w.r - w.l).toBeGreaterThan(BAT_R * 5);
      }
    }
    expect(makeCave(20, 'normal').height).toBeGreaterThan(makeCave(0, 'normal').height);
  });

  it('pings have a cooldown and wake nearby owls', () => {
    const c = newCareer(1, 'normal');
    const r = newRun(c, 10);
    const owl = r.cave.owls[0]!;
    r.x = owl.x;
    r.y = owl.y + 100;
    expect(ping(r)).toBe(true);
    expect(ping(r)).toBe(false);
    expect(owl.awake).toBeGreaterThan(0);
    step(r, 0, 0, PING_CD + 0.01, 'normal');
    expect(ping(r)).toBe(true);
  });

  it('a gentle brush against a wall is harmless, a crash costs a heart', () => {
    const c = newCareer(1, 'normal');
    const r = newRun(c, 0);
    const w = wallsAt(r.cave, r.y);
    r.x = w.r - BAT_R + 0.5;
    r.vx = CRASH * 0.5;
    expect(step(r, 0, 0, 1 / 60, 'normal')).toContain('brush');
    expect(r.hearts).toBe(HEARTS);
    r.x = w.r - BAT_R + 0.5;
    r.vx = CRASH * 2.5;
    expect(step(r, 0, 0, 1 / 60, 'normal')).toContain('bump');
    expect(r.hearts).toBe(HEARTS - 1);
  });

  it('eating moths mends hearts', () => {
    const c = newCareer(1, 'normal');
    const r = newRun(c, 2);
    r.hearts = 1;
    for (let k = 0; k < HEAL_EVERY; k++) {
      const m = r.cave.moths[k]!;
      r.x = m.x;
      r.y = m.y;
      m.ph = 0;
      r.vx = r.vy = 0;
      step(r, 0, 0, 0, 'normal');
    }
    expect(r.eaten).toBe(HEAL_EVERY);
    expect(r.hearts).toBe(2);
  });

  it('flying up to the exit wins the cavern and unlocks the next; stars reward moths', () => {
    const c = newCareer(1, 'normal');
    const r = newRun(c, 0);
    r.y = -r.cave.height + 60;
    r.x = wallsAt(r.cave, r.y).l + 60;
    step(r, 0, -1, 0.1, 'normal');
    expect(r.over).toBe('won');
    expect(starsFor(r)).toBe(1);
    r.eaten = r.cave.moths.length;
    expect(starsFor(r)).toBe(3);
    expect(settle(c, r)).toBe(3);
    expect(c.unlocked).toBe(1);
  });
});
