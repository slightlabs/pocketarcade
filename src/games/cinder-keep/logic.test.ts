import { describe, expect, it } from 'vitest';
import {
  build, burst, buyPerk, createKeep, CX, CY, FOES, GATE, heroDmg, NIGHTS, repairKeep, repairWalls, score, segmentAt,
  startNight, stepNight, TOWER_COST, upgradeCost, upgradeTower, waveFor, WALL_R, wallRepairCost,
} from './logic';

describe('Cinder Keep', () => {
  it('starts on day one with full walls and no towers', () => {
    const s = createKeep(1);
    expect(s.phase).toBe('day');
    expect(s.night).toBe(1);
    expect(s.walls.every((w) => w === s.wallMax)).toBe(true);
    expect(s.towers.every((t) => t === null)).toBe(true);
    expect(createKeep(1, 'easy').gold).toBeGreaterThan(s.gold);
  });

  it('builds and upgrades towers for gold, by day only', () => {
    const s = createKeep(2);
    s.gold = 1000;
    expect(build(s, 0, 'archer')).toBe(true);
    expect(s.gold).toBe(1000 - TOWER_COST.archer);
    expect(build(s, 0, 'brazier')).toBe(false);
    expect(upgradeTower(s, 0)).toBe(true);
    expect(upgradeTower(s, 0)).toBe(true);
    expect(s.towers[0]!.level).toBe(3);
    expect(upgradeCost(s.towers[0]!)).toBe(Infinity);
    startNight(s);
    expect(build(s, 1, 'ballista')).toBe(false);
  });

  it('perks raise the hero and cap at three', () => {
    const s = createKeep(3);
    s.gold = 5000;
    const d = heroDmg(s);
    for (let i = 0; i < 4; i++) buyPerk(s, 'sword');
    expect(s.perks.sword).toBe(3);
    expect(heroDmg(s)).toBeGreaterThan(d);
  });

  it('repairs cost gold in proportion to damage', () => {
    const s = createKeep(4);
    expect(wallRepairCost(s)).toBe(0);
    expect(repairWalls(s)).toBe(false);
    s.walls[3] = 0;
    s.keep = 200;
    const c = wallRepairCost(s);
    expect(c).toBe(Math.ceil(s.wallMax / 4));
    expect(repairWalls(s)).toBe(true);
    expect(s.walls[3]).toBe(s.wallMax);
    expect(repairKeep(s)).toBe(true);
    expect(s.keep).toBe(s.keepMax);
  });

  it('maps positions to wall segments; the gate faces south', () => {
    expect(segmentAt(CX + 100, CY)).toBe(0);
    expect(segmentAt(CX, CY + 100)).toBe(GATE);
    expect(segmentAt(CX - 100, CY)).toBe(4);
  });

  it('waves grow each night and the last brings the giant', () => {
    const a = createKeep(5);
    const n1 = waveFor(a).length;
    a.night = 6;
    expect(waveFor(a).length).toBeGreaterThan(n1);
    a.night = NIGHTS;
    expect(waveFor(a)).toContain('giant');
    a.night = 1;
    expect(waveFor(a)).not.toContain('giant');
  });

  it('foes batter walls before reaching the keep', () => {
    const s = createKeep(6);
    const n = startNight(s);
    n.queue = [];
    n.hero.x = 20;
    n.hero.y = 600;
    n.hero.down = 999;
    n.foes.push({ id: 1, kind: 'brute', x: CX + WALL_R + 40, y: CY, hp: 9999, maxHp: 9999, burn: 0, cd: 0, flash: 0, busy: '' });
    for (let i = 0; i < 60 * 5; i++) stepNight(s, n, 1 / 60, 0, 0);
    expect(s.walls[0]).toBeLessThan(s.wallMax);
    expect(s.keep).toBe(s.keepMax);
    for (let i = 0; i < 60 * 60 && s.phase === 'night'; i++) stepNight(s, n, 1 / 60, 0, 0);
    expect(s.walls[0]).toBe(0);
    expect(s.keep).toBe(0);
    expect(s.phase).toBe('lost');
  });

  it('clearing a night pays gold and brings the next day', () => {
    const s = createKeep(7);
    const n = startNight(s);
    n.queue = ['goblin'];
    const g = s.gold;
    for (let i = 0; i < 60 * 60 && s.phase === 'night'; i++) {
      const f = n.foes[0];
      // Walk the hero to the goblin.
      const mx = f ? Math.sign(f.x - n.hero.x) : 0;
      const my = f ? Math.sign(f.y - n.hero.y) : 0;
      stepNight(s, n, 1 / 60, mx, my);
    }
    expect(s.phase).toBe('day');
    expect(s.night).toBe(2);
    expect(s.kills).toBe(1);
    expect(s.gold).toBeGreaterThan(g + FOES.goblin.gold);
  });

  it('the ember burst hurts nearby foes and then recharges', () => {
    const s = createKeep(8);
    const n = startNight(s);
    n.hero.burstCd = 0;
    n.foes.push({ id: 1, kind: 'goblin', x: n.hero.x + 30, y: n.hero.y, hp: 200, maxHp: 200, burn: 0, cd: 0, flash: 0, busy: '' });
    expect(burst(s, n).length).toBeGreaterThan(0);
    expect(n.foes[0]!.hp).toBeLessThan(200);
    expect(n.foes[0]!.burn).toBeGreaterThan(0);
    expect(burst(s, n)).toEqual([]);
  });

  it('winning scores more than losing on the same night', () => {
    const a = createKeep(9);
    a.night = NIGHTS;
    a.phase = 'won';
    const b = createKeep(9);
    b.night = NIGHTS;
    b.phase = 'lost';
    expect(score(a)).toBeGreaterThan(score(b));
  });
});
