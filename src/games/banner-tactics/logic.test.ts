import { describe, expect, it } from 'vitest';
import {
  act, COLS, createCampaign, endTurn, enemyStep, finishBattle, FOREST, forecast, GRASS, HILL, makeMap, move, pathTo, plan,
  rangeOf, reach, ROCK, ROWS, score, STAGES, startBattle, takeBoon, targets, WATER, type Battle, type Unit,
} from './logic';

const flat = (b: Battle) => b.map.fill(GRASS);
const only = (b: Battle, ...keep: Unit[]) => (b.units = keep);

describe('Banner Tactics', () => {
  it('starts with a squad of four at camp', () => {
    const c = createCampaign(1);
    expect(c.squad.map((u) => u.kind)).toEqual(['knight', 'archer', 'mage', 'cleric']);
    expect(c.phase).toBe('camp');
    expect(c.banners).toBe(3);
  });

  it('maps keep both deployment zones open and connected', () => {
    for (let seed = 1; seed < 40; seed++) {
      const c = createCampaign(seed);
      const m = makeMap(c);
      for (let x = 0; x < COLS; x++) for (const y of [0, ROWS - 1]) expect(m[y * COLS + x]).toBeLessThan(WATER);
      // Every open tile is reachable from the player zone.
      const seen = new Set([ (ROWS - 1) * COLS + 4 ]);
      const q = [...seen];
      while (q.length) {
        const i = q.pop()!;
        const x = i % COLS;
        const y = (i - x) / COLS;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx!;
          const ny = y + dy!;
          const j = ny * COLS + nx;
          if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !seen.has(j) && m[j]! < WATER) {
            seen.add(j);
            q.push(j);
          }
        }
      }
      m.forEach((t, i) => t < WATER && expect(seen.has(i)).toBe(true));
    }
  });

  it('forest costs more to cross and water blocks; flyers ignore both', () => {
    const c = createCampaign(2);
    const b = startBattle(c);
    flat(b);
    const k = b.units[0]!;
    only(b, k);
    k.x = 4;
    k.y = 6;
    expect(reach(b, k).has(6 * COLS + 7)).toBe(true);
    b.map[6 * COLS + 5] = FOREST;
    b.map[6 * COLS + 6] = FOREST;
    expect(reach(b, k).has(6 * COLS + 7)).toBe(false);
    b.map.fill(WATER);
    b.map[6 * COLS + 4] = GRASS;
    expect(reach(b, k).size).toBe(1);
    k.kind = 'wyrm';
    expect(reach(b, k).size).toBeGreaterThan(5);
    expect(pathTo(b, k, 4, 3)).toHaveLength(3);
  });

  it('archers shoot two to three tiles, one more from a hill', () => {
    const c = createCampaign(3);
    const b = startBattle(c);
    flat(b);
    const a = b.units.find((u) => u.kind === 'archer')!;
    expect(rangeOf(b, a)).toEqual([2, 3]);
    b.map[a.y * COLS + a.x] = HILL;
    expect(rangeOf(b, a)).toEqual([2, 4]);
  });

  it('damage uses attack, defence and cover; melee hits back', () => {
    const c = createCampaign(4);
    const b = startBattle(c);
    flat(b);
    const k = b.units[0]!;
    const foe = b.units.find((u) => u.side === 1)!;
    only(b, k, foe);
    k.x = 4;
    k.y = 6;
    foe.x = 4;
    foe.y = 5;
    const f = forecast(b, k, foe);
    expect(f.dmg).toBe(Math.max(1, k.atk - foe.def));
    b.map[5 * COLS + 4] = FOREST;
    expect(forecast(b, k, foe).dmg).toBe(Math.max(1, k.atk - foe.def - 2));
    foe.hp = 100;
    const ev = act(c, b, k, foe);
    expect(ev.some((e) => e.t === 'counter')).toBe(true);
    expect(k.hp).toBeLessThan(k.maxHp);
    expect(k.acted).toBe(true);
  });

  it('the cleric heals a hurt ally, and the mage splashes neighbours', () => {
    const c = createCampaign(5);
    const b = startBattle(c);
    flat(b);
    const [k, , m, cl] = b.units as [Unit, Unit, Unit, Unit];
    const foes = b.units.filter((u) => u.side === 1).slice(0, 2);
    only(b, k, m, cl, ...foes);
    k.hp = 10;
    cl.x = k.x + 1;
    cl.y = k.y;
    expect(targets(b, cl)).toContain(k);
    act(c, b, cl, k);
    expect(k.hp).toBeGreaterThan(10);
    m.x = 4;
    m.y = 7;
    foes[0]!.x = 4;
    foes[0]!.y = 5;
    foes[1]!.x = 5;
    foes[1]!.y = 5;
    foes.forEach((f) => (f.hp = 50));
    act(c, b, m, foes[0]!);
    expect(foes[1]!.hp).toBeLessThan(50);
  });

  it('kills give experience and levels raise stats', () => {
    const c = createCampaign(6);
    const b = startBattle(c);
    flat(b);
    const k = b.units[0]!;
    const foe = b.units.find((u) => u.side === 1)!;
    only(b, k, foe);
    k.x = 4;
    k.y = 6;
    foe.x = 4;
    foe.y = 5;
    foe.hp = 1;
    k.xp = 95;
    const atk = k.atk;
    const ev = act(c, b, k, foe);
    expect(ev.some((e) => e.t === 'level')).toBe(true);
    expect(k.lv).toBe(2);
    expect(k.atk).toBeGreaterThan(atk);
    expect(b.phase).toBe('won');
  });

  it('moves only onto reachable tiles, once per turn', () => {
    const c = createCampaign(7);
    const b = startBattle(c);
    flat(b);
    const k = b.units[0]!;
    expect(move(b, k, k.x, k.y - 9)).toBe(false);
    expect(move(b, k, k.x, k.y - 3)).toBe(true);
    expect(move(b, k, k.x, k.y - 1)).toBe(false);
  });

  it('enemies close in and attack, then hand the turn back', () => {
    const c = createCampaign(8);
    const b = startBattle(c);
    flat(b);
    const k = b.units[0]!;
    const foe = b.units.find((u) => u.side === 1)!;
    only(b, k, foe);
    k.x = 4;
    k.y = 6;
    foe.x = 4;
    foe.y = 3;
    expect(plan(b, foe).target).toBe(k);
    endTurn(b);
    const step = enemyStep(c, b)!;
    expect(step.u).toBe(foe);
    expect(Math.abs(foe.x - k.x) + Math.abs(foe.y - k.y)).toBe(1);
    expect(k.hp).toBeLessThan(k.maxHp);
    expect(enemyStep(c, b)).toBeNull();
    expect(b.phase).toBe('player');
    expect(b.turn).toBe(2);
  });

  it('a won battle advances with rewards; a lost one costs a banner', () => {
    const c = createCampaign(9);
    let b = startBattle(c);
    b.phase = 'won';
    b.units[0]!.lv = 3;
    finishBattle(c);
    expect(c.stage).toBe(1);
    expect(c.squad[0]!.lv).toBe(3);
    expect(c.boons).toHaveLength(3);
    expect(takeBoon(c, 0)).toBe(true);
    b = startBattle(c);
    b.phase = 'lost';
    finishBattle(c);
    expect(c.stage).toBe(1);
    expect(c.banners).toBe(2);
    c.banners = 1;
    startBattle(c).phase = 'lost';
    finishBattle(c);
    expect(c.phase).toBe('over');
  });

  it('recruits join after battles four and eight; bosses guard six and twelve', () => {
    const c = createCampaign(10);
    c.stage = 3;
    const boons = (c.boons = [{ kind: 'recruit' as const, unit: 0, cls: 'archer' as const }]);
    expect(boons).toHaveLength(1);
    takeBoon(c, 0);
    expect(c.squad).toHaveLength(5);
    c.stage = 5;
    expect(startBattle(c).units.some((u) => u.kind === 'warlord')).toBe(true);
    c.stage = STAGES - 1;
    expect(startBattle(c).units.some((u) => u.kind === 'wyrm')).toBe(true);
    c.stage = STAGES;
    c.phase = 'won';
    expect(score(c)).toBeGreaterThan(STAGES * 600);
    expect(ROCK).toBe(4);
  });
});
