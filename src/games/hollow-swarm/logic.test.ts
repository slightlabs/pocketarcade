import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { BOSS_AT, choose, createSwarm, FOE, gainXp, MAX_FOES, offer, RUN_SECONDS, score, spawn, step, xpNeed, type Ev } from './logic';

const run = (s: ReturnType<typeof createSwarm>, seconds: number, mx = 0, my = 0) => {
  const ev: Ev[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    ev.push(...step(s, 1 / 60, mx, my));
    while (s.offer) choose(s, 0);
    if (s.phase !== 'play') break;
  }
  return ev;
};

describe('Hollow Swarm', () => {
  it('moves the player at its speed', () => {
    const s = createSwarm(createRng(1));
    for (let i = 0; i < 60; i++) step(s, 1 / 60, 1, 0);
    expect(s.x).toBeCloseTo(120, 0);
    expect(s.fx).toBe(1);
  });

  it('spawns foes over time, more as the clock runs', () => {
    const s = createSwarm(createRng(2));
    s.hp = 1e9;
    s.maxHp = 1e9;
    run(s, 10);
    const early = s.foes.length + s.kills;
    expect(early).toBeGreaterThan(5);
    const t = createSwarm(createRng(2));
    t.t = 600;
    expect(t.foes.length).toBe(0);
    t.hp = t.maxHp = 1e9;
    t.ringAt = 1e9;
    t.bossIdx = 3;
    run(t, 10);
    expect(t.foes.length + t.kills).toBeGreaterThan(early * 3);
  });

  it('never keeps more than the cap of foes from spawns', () => {
    const s = createSwarm(createRng(3));
    s.hp = s.maxHp = 1e9;
    s.t = 800;
    s.ringAt = 1e9;
    s.bossIdx = 3;
    s.weapons = {};
    run(s, 30);
    expect(s.foes.length).toBeLessThanOrEqual(MAX_FOES + 10);
  }, 20000); // a long simulation; slow under a parallel full run

  it('the bolt kills a nearby mite and drops a gem worth its xp', () => {
    const s = createSwarm(createRng(4));
    s.ringAt = 1e9;
    s.spawnAcc = -1e9;
    spawn(s, 'mite', 80, 0);
    run(s, 2);
    expect(s.kills).toBe(1);
    expect(s.gems.length + s.xp).toBeGreaterThan(0);
  });

  it('touching a foe hurts, and dying ends the run', () => {
    const s = createSwarm(createRng(5));
    s.spawnAcc = -1e9;
    s.weapons = {};
    const f = spawn(s, 'brute', 5, 0);
    f.hp = f.maxHp = 1e9;
    const ev = run(s, 30);
    expect(ev.some((e) => e.t === 'hurt')).toBe(true);
    expect(s.phase).toBe('dead');
    expect(step(s, 1 / 60, 1, 0)).toEqual([]);
  });

  it('gems are pulled in and give xp; levels offer three different upgrades', () => {
    const s = createSwarm(createRng(6));
    s.spawnAcc = -1e9;
    s.gems.push({ x: 30, y: 0, xp: xpNeed(1), kind: 'xp', pull: false });
    const ev: Ev[] = [];
    for (let i = 0; i < 30 && !s.offer; i++) ev.push(...step(s, 1 / 60, 0, 0));
    expect(ev.some((e) => e.t === 'level')).toBe(true);
    expect(s.level).toBe(2);
    expect(s.offer).toHaveLength(3);
    expect(new Set(s.offer).size).toBe(3);
    // The run is frozen while choosing.
    const t = s.t;
    step(s, 1, 0, 0);
    expect(s.t).toBe(t);
  });

  it('choosing applies the upgrade, and several levels queue up', () => {
    const s = createSwarm(createRng(7));
    gainXp(s, xpNeed(1) + xpNeed(2), []);
    expect(s.pendingLevels).toBe(2);
    s.offer = ['vigor', 'orbit', 'might'];
    choose(s, 0);
    expect(s.maxHp).toBe(120);
    expect(s.offer).not.toBeNull();
    s.offer = ['orbit', 'might', 'swift'];
    choose(s, 0);
    expect(s.weapons.orbit).toBe(1);
    expect(s.offer).toBeNull();
  });

  it('offers Mend once everything is maxed', () => {
    const s = createSwarm(createRng(8));
    s.weapons = { bolt: 5, orbit: 5, nova: 5, chain: 5, comet: 5 };
    s.passives = { might: 5, haste: 5, swift: 5, magnet: 5, vigor: 5, armor: 5 };
    s.pendingLevels = 1;
    offer(s);
    expect(s.offer).toEqual(['mend']);
    s.hp = 1;
    choose(s, 0);
    expect(s.hp).toBe(s.maxHp);
  });

  it('a boss rises at each boss time, and slaying the last one wins', () => {
    const s = createSwarm(createRng(9));
    s.t = BOSS_AT[0]! - 0.01;
    s.ringAt = 1e9;
    s.spawnAcc = -1e9;
    const ev = step(s, 1 / 60, 0, 0);
    expect(ev.some((e) => e.t === 'boss')).toBe(true);
    expect(s.foes.some((f) => f.kind === 'maw')).toBe(true);
    const w = createSwarm(createRng(10));
    w.bossIdx = 3;
    w.bosses = 2;
    w.t = RUN_SECONDS;
    w.spawnAcc = -1e9;
    w.ringAt = 1e9;
    const boss = spawn(w, 'maw', 140, 0);
    boss.hp = 1;
    run(w, 1);
    expect(w.phase).toBe('won');
    expect(score(w)).toBeGreaterThan(2000 + 3 * 500);
  });

  it('easy foes have less health than hard ones', () => {
    const e = createSwarm(createRng(11), 'easy');
    const h = createSwarm(createRng(11), 'hard');
    expect(spawn(e, 'grub', 0, 0).hp).toBeLessThan(spawn(h, 'grub', 0, 0).hp);
    expect(FOE.maw.hp).toBeGreaterThan(FOE.brute.hp * 10);
  });

  it('a long run with a simple build survives a while and scores', () => {
    const s = createSwarm(createRng(12), 'easy');
    run(s, 120, 0.3, 0.2);
    expect(s.t).toBeGreaterThan(30);
    expect(s.kills).toBeGreaterThan(20);
  });
});
