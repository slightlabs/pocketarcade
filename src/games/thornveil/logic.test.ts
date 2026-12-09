import { describe, expect, it } from 'vitest';
import { buyMeta, choose, createRun, maxHp, metaCost, newMeta, rollChoices, RUN_TIME, score, settle, spawn, speed, stats, step, WEAPONS, xpNeed, type Run } from './logic';

const run = (diff: 'easy' | 'normal' | 'hard' = 'normal', map = 0) => createRun(7, diff, map, newMeta());
const quietStep = (r: Run, dt: number, ix = 0, iy = 0) => {
  r.spawnAcc = -1e9;
  return step(r, dt, ix, iy);
};

describe('Thornveil', () => {
  it('starts with a witch bolt and full health', () => {
    const r = run();
    expect(r.weapons).toEqual({ bolt: 1 });
    expect(r.hp).toBe(maxHp(r));
    expect(r.phase).toBe('play');
  });

  it('moves the hero with input at its speed', () => {
    const r = run();
    quietStep(r, 1, 1, 0);
    expect(r.x).toBeCloseTo(speed(r), 0);
    expect(r.face).toBe(1);
  });

  it('spawns foes over time, faster later', () => {
    const a = run();
    for (let i = 0; i < 600; i++) step(a, 1 / 60, 0, 0);
    const early = a.foes.length + a.kills;
    const b = run();
    b.t = 400;
    for (let i = 0; i < 600; i++) step(b, 1 / 60, 0, 0);
    expect(b.foes.length + b.kills).toBeGreaterThan(early);
  });

  it('the bolt kills a nearby foe, which drops experience', () => {
    const r = run();
    const f = spawn(r, 'bat', { x: 80, y: 0 });
    f.spd = 0;
    for (let i = 0; i < 120 && r.kills === 0; i++) quietStep(r, 1 / 60);
    expect(r.kills).toBe(1);
    expect(r.drops.some((d) => d.k === 'xp')).toBe(true);
  });

  it('collecting experience levels up and offers three choices', () => {
    const r = run();
    r.drops.push({ x: 5, y: 0, k: 'xp', v: xpNeed(1), pull: false });
    quietStep(r, 1 / 60);
    expect(r.level).toBe(2);
    expect(r.phase).toBe('level');
    expect(r.choices).toHaveLength(3);
    quietStep(r, 1);
    expect(r.t).toBeLessThan(0.1);
    expect(choose(r, 0)).toBe(true);
    expect(r.phase).toBe('play');
  });

  it('never offers more than four weapons or upgrades past level five', () => {
    const r = run();
    r.weapons = { bolt: 5, orbit: 2, nova: 1, chain: 1 };
    r.passives = { might: 5, haste: 5, swift: 5, vigor: 5 };
    for (let k = 0; k < 30; k++)
      for (const c of rollChoices(r)) {
        if (c.t === 'weapon') {
          expect(['orbit', 'nova', 'chain']).toContain(c.id);
        }
        expect(c.t).not.toBe('passive');
      }
  });

  it('weapons get stronger with level', () => {
    for (const w of WEAPONS) {
      const a = stats(w, 1);
      const b = stats(w, 5);
      expect(b.dmg).toBeGreaterThan(a.dmg);
      expect(b.cd).toBeLessThanOrEqual(a.cd);
    }
  });

  it('foes hurt on contact, with a moment of invulnerability', () => {
    const r = run();
    r.weapons = {};
    spawn(r, 'ghoul', { x: 0, y: 0 });
    quietStep(r, 1 / 60);
    const hp = r.hp;
    expect(hp).toBeLessThan(maxHp(r));
    quietStep(r, 1 / 60);
    expect(r.hp).toBe(hp);
  });

  it('death ends the run unless Second Wind saves you', () => {
    const r = run();
    r.weapons = {};
    r.hp = 1;
    spawn(r, 'brute', { x: 0, y: 0 });
    quietStep(r, 1 / 60);
    expect(r.phase).toBe('dead');
    const meta = newMeta();
    meta.ups.revive = 1;
    const s = createRun(7, 'normal', 0, meta);
    s.weapons = {};
    s.hp = 1;
    spawn(s, 'brute', { x: 0, y: 0 });
    quietStep(s, 1 / 60);
    expect(s.phase).toBe('play');
    expect(s.hp).toBeCloseTo(maxHp(s) / 2, 0);
  });

  it('elites arrive every three minutes and drop a chest', () => {
    const r = run();
    r.t = 179.99;
    quietStep(r, 1 / 30);
    const elite = r.foes.find((f) => f.k === 'elite')!;
    expect(elite).toBeTruthy();
    elite.hp = 1;
    elite.x = r.x + 40;
    elite.y = r.y;
    for (let i = 0; i < 120 && r.foes.includes(elite); i++) quietStep(r, 1 / 60);
    expect(r.drops.some((d) => d.k === 'chest')).toBe(true);
  });

  it('the Night Lord appears at ten minutes and defeating it wins', () => {
    const r = run();
    r.t = RUN_TIME - 0.01;
    quietStep(r, 1 / 30);
    const boss = r.foes.find((f) => f.k === 'boss')!;
    expect(boss).toBeTruthy();
    boss.hp = 1;
    boss.x = r.x + 60;
    boss.y = r.y;
    for (let i = 0; i < 120 && r.phase === 'play'; i++) quietStep(r, 1 / 60);
    expect(r.phase).toBe('won');
    expect(score(r)).toBeGreaterThan(4000);
  });

  it('settling banks coins, records the best score and unlocks the next map', () => {
    const m = newMeta();
    const r = run();
    r.kills = 100;
    r.coins = 30;
    r.phase = 'won';
    settle(m, r);
    expect(m.coins).toBeGreaterThan(30);
    expect(m.best[0]).toBe(score(r));
    expect(m.unlocked).toBe(2);
  });

  it('permanent upgrades cost coins and apply to new runs', () => {
    const m = newMeta();
    expect(buyMeta(m, 'health')).toBe(false);
    m.coins = 1000;
    const cost = metaCost(m, 'health');
    expect(buyMeta(m, 'health')).toBe(true);
    expect(m.coins).toBe(1000 - cost);
    expect(maxHp(createRun(1, 'normal', 0, m))).toBeGreaterThan(maxHp(run()));
  });

  it('harder settings and later maps make foes tougher', () => {
    const e = spawn(run('easy'), 'ghoul');
    const h = spawn(run('hard'), 'ghoul');
    const m3 = spawn(run('normal', 2), 'ghoul');
    expect(h.hp).toBeGreaterThan(e.hp);
    expect(m3.hp).toBeGreaterThan(spawn(run('normal', 0), 'ghoul').hp);
  });
});
