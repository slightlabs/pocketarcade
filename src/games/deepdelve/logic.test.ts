import { describe, expect, it } from 'vitest';
import { act, bossAlive, buildFloor, choose, createDelve, FLOORS, FOES, idx, MH, MW, score, tile, type DelveState, type Mob } from './logic';

/** Flood fill from the player: every floor tile, the stairs included, must be reachable. */
function reachable(s: DelveState): Set<number> {
  const seen = new Set([idx(s.p.x, s.p.y)]);
  const q = [[s.p.x, s.p.y]];
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x! + dx!;
      const ny = y! + dy!;
      if (tile(s, nx, ny) && !seen.has(idx(nx, ny))) {
        seen.add(idx(nx, ny));
        q.push([nx, ny]);
      }
    }
  }
  return seen;
}

const clearAround = (s: DelveState) => {
  s.mobs = [];
  s.items = [];
};

describe('Deepdelve', () => {
  it('builds connected floors with stairs, foes and a chest', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = createDelve('warrior', seed);
      const open = s.map.filter((t) => t > 0).length;
      expect(reachable(s).size).toBe(open);
      expect(s.map.filter((t) => t === 2)).toHaveLength(1);
      expect(s.mobs.length).toBeGreaterThan(2);
      expect(s.items.some((i) => i.kind === 'chest')).toBe(true);
      expect(tile(s, s.p.x, s.p.y)).toBe(1);
    }
  });

  it('is deterministic for a seed, so a saved run carries on the same way', () => {
    const a = createDelve('rogue', 7);
    const b = JSON.parse(JSON.stringify(a)) as DelveState;
    for (const d of ['up', 'left', 'down', 'right', 'wait'] as const) {
      act(a, d);
      act(b, d);
    }
    expect(b).toEqual(a);
  });

  it('heroes start differently', () => {
    expect(createDelve('warrior', 1).p.maxHp).toBeGreaterThan(createDelve('rogue', 1).p.maxHp);
    expect(createDelve('seer', 1).p.potions).toBe(3);
  });

  it('bumping a foe attacks it, and killing gives xp and score', () => {
    const s = createDelve('warrior', 3);
    clearAround(s);
    const m: Mob = { id: 99, kind: 'rat', x: s.p.x + 1, y: s.p.y, hp: 1, maxHp: 4, atk: 2, def: 0, awake: true, frozen: 0, tick: 0 };
    s.map[idx(m.x, m.y)] = 1;
    s.mobs.push(m);
    const before = { x: s.p.x, score: score(s) };
    const ev = act(s, 'right');
    expect(ev.some((e) => e.t === 'kill')).toBe(true);
    expect(s.p.x).toBe(before.x);
    expect(s.p.xp).toBe(FOES.rat.xp);
    expect(score(s)).toBeGreaterThan(before.score);
  });

  it('adjacent foes hit back, and the run ends at 0 health', () => {
    const s = createDelve('rogue', 4);
    clearAround(s);
    s.map[idx(s.p.x + 1, s.p.y)] = 1;
    s.mobs.push({ id: 99, kind: 'orc', x: s.p.x + 1, y: s.p.y, hp: 999, maxHp: 999, atk: 50, def: 0, awake: true, frozen: 0, tick: 0 });
    const ev = act(s, 'wait');
    expect(ev.some((e) => e.t === 'hurt')).toBe(true);
    expect(s.phase).toBe('dead');
    expect(act(s, 'left')).toEqual([]);
  });

  it('levels up when xp is enough', () => {
    const s = createDelve('warrior', 5);
    clearAround(s);
    s.p.xp = 14;
    s.map[idx(s.p.x + 1, s.p.y)] = 1;
    s.mobs.push({ id: 99, kind: 'rat', x: s.p.x + 1, y: s.p.y, hp: 1, maxHp: 1, atk: 0, def: 0, awake: true, frozen: 0, tick: 0 });
    const ev = act(s, 'right');
    expect(ev.some((e) => e.t === 'level')).toBe(true);
    expect(s.p.level).toBe(2);
    expect(s.p.atk).toBe(6);
  });

  it('potions heal and are used up', () => {
    const s = createDelve('seer', 6);
    clearAround(s);
    s.p.hp = 5;
    act(s, 'drink');
    expect(s.p.hp).toBe(5 + Math.round(24 * 0.5));
    expect(s.p.potions).toBe(2);
    s.p.hp = s.p.maxHp;
    expect(act(s, 'drink')).toEqual([]);
  });

  it('chests offer three different relics, and picking one applies it', () => {
    const s = createDelve('warrior', 8);
    clearAround(s);
    s.map[idx(s.p.x + 1, s.p.y)] = 1;
    s.items.push({ kind: 'chest', x: s.p.x + 1, y: s.p.y, value: 0 });
    act(s, 'right');
    expect(s.offer).toHaveLength(3);
    expect(new Set(s.offer).size).toBe(3);
    expect(act(s, 'left')).toEqual([]);
    s.offer = ['heart', 'iron', 'ember'];
    choose(s, 0);
    expect(s.offer).toBeNull();
    expect(s.p.maxHp).toBe(40);
  });

  it('gold is boosted for the rogue and the lucky coin', () => {
    const s = createDelve('rogue', 9);
    clearAround(s);
    s.p.relics.push('coin');
    s.map[idx(s.p.x + 1, s.p.y)] = 1;
    s.items.push({ kind: 'gold', x: s.p.x + 1, y: s.p.y, value: 10 });
    act(s, 'right');
    expect(s.p.gold).toBe(Math.round(10 * 1.5 * 1.5));
  });

  it('stairs descend, but are sealed while a guardian lives', () => {
    const s = createDelve('warrior', 10);
    clearAround(s);
    const sx = s.p.x + 1;
    s.map[idx(sx, s.p.y)] = 2;
    act(s, 'right');
    expect(s.floor).toBe(2);
    const t = createDelve('warrior', 11);
    t.floor = 5;
    buildFloor(t);
    expect(bossAlive(t)).toBe(true);
    const boss = t.mobs.find((m) => FOES[m.kind].boss)!;
    t.mobs = [boss];
    boss.x = 0;
    boss.y = 0;
    boss.awake = false;
    t.map[idx(t.p.x + 1, t.p.y)] = 2;
    act(t, 'right');
    expect(t.floor).toBe(5);
  });

  it('slaying the last guardian wins the run', () => {
    const s = createDelve('warrior', 12);
    s.floor = FLOORS;
    buildFloor(s);
    const boss = s.mobs.find((m) => m.kind === 'wyrm')!;
    s.mobs = [boss];
    boss.x = s.p.x + 1;
    boss.y = s.p.y;
    boss.hp = 1;
    s.map[idx(boss.x, boss.y)] = 1;
    act(s, 'right');
    expect(s.phase).toBe('won');
    expect(score(s)).toBeGreaterThanOrEqual(1000 + 14 * 100);
  });

  it('frozen foes skip their turn', () => {
    const s = createDelve('warrior', 13);
    clearAround(s);
    s.map[idx(s.p.x + 1, s.p.y)] = 1;
    s.mobs.push({ id: 99, kind: 'orc', x: s.p.x + 1, y: s.p.y, hp: 99, maxHp: 99, atk: 5, def: 0, awake: true, frozen: 1, tick: 0 });
    expect(act(s, 'wait').some((e) => e.t === 'hurt')).toBe(false);
    expect(act(s, 'wait').some((e) => e.t === 'hurt')).toBe(true);
  });

  it('keeps the map inside its bounds', () => {
    const s = createDelve('seer', 14);
    expect(s.map).toHaveLength(MW * MH);
    for (let x = 0; x < MW; x++) expect(tile(s, x, 0)).toBe(0);
  });
});
