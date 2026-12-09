import { describe, expect, it } from 'vitest';
import {
  buy, CARDS, choices, createRun, endTurn, enter, FLOORS, fx, hitFor, intent, makeMap, mystery, needsTarget, play, POOL,
  removeCard, rest, score, startFight, takeCard, type Run,
} from './logic';

const fightWith = (r: Run, kinds: string[], hand: string[]) => {
  const f = startFight(r, kinds, 'fight');
  f.hand = hand.map((id) => ({ id, up: false }));
  f.en = 3;
  return f;
};

describe('Runeward', () => {
  it('starts with ten cards and a map whose first floor is open', () => {
    const r = createRun(1);
    expect(r.deck).toHaveLength(10);
    expect(choices(r).length).toBeGreaterThan(0);
    expect(choices(r).every((i) => r.map[i]!.f === 0)).toBe(true);
  });

  it('maps lead from the first floor to a single boss', () => {
    for (let seed = 1; seed < 30; seed++) {
      const m = makeMap({ seed });
      expect(m.filter((n) => n.kind === 'boss')).toHaveLength(1);
      expect(m.every((n) => n.f === FLOORS - 1 || n.next.length > 0)).toBe(true);
      expect(m.filter((n) => n.f === FLOORS - 2).every((n) => n.kind === 'rest')).toBe(true);
    }
  });

  it('strikes deal damage through block; guards give block', () => {
    const r = createRun(2);
    const f = fightWith(r, ['golem'], ['strike', 'guard']);
    const foe = f.foes[0]!;
    foe.blk = 4;
    const hp = foe.hp;
    expect(play(r, 0, 0)).toBe(true);
    expect(foe.hp).toBe(hp - 2);
    expect(foe.blk).toBe(0);
    play(r, 0);
    expect(f.blk).toBe(5);
    expect(f.en).toBe(1);
  });

  it('cards cost energy', () => {
    const r = createRun(3);
    const f = fightWith(r, ['golem'], ['smite', 'smite']);
    expect(play(r, 0)).toBe(true);
    expect(play(r, 0)).toBe(false);
    expect(f.hand).toHaveLength(1);
  });

  it('weak, exposed and might change damage', () => {
    const base = { burn: 0, weak: 0, expo: 0, might: 0, fort: 0, pyre: 0 };
    expect(hitFor(10, base, base)).toBe(10);
    expect(hitFor(10, { ...base, weak: 1 }, base)).toBe(7);
    expect(hitFor(10, base, { ...base, expo: 1 })).toBe(15);
    expect(hitFor(10, { ...base, might: 2 }, base)).toBe(12);
  });

  it('area cards hit every foe, and burn ticks on their turn', () => {
    const r = createRun(4);
    const f = fightWith(r, ['golem', 'golem'], ['inferno']);
    const hp = f.foes.map((e) => e.hp);
    play(r, 0);
    f.foes.forEach((e, i) => expect(e.hp).toBe(hp[i]! - 6));
    expect(f.foes.every((e) => e.burn === 3)).toBe(true);
    endTurn(r);
    f.foes.forEach((e, i) => expect(e.hp).toBeLessThanOrEqual(hp[i]! - 9));
    expect(needsTarget({ id: 'inferno', up: false })).toBe(false);
    expect(needsTarget({ id: 'strike', up: false })).toBe(true);
  });

  it('foes carry out their shown intent and the next turn draws five', () => {
    const r = createRun(5);
    const f = fightWith(r, ['raider'], []);
    const foe = f.foes[0]!;
    foe.step = 0;
    expect(intent(foe)).toEqual({ k: 'atk', n: 8 });
    const hp = r.hp;
    endTurn(r);
    expect(r.hp).toBeLessThan(hp);
    expect(foe.step).toBe(1);
    expect(f.hand).toHaveLength(5);
    expect(f.turn).toBe(2);
  });

  it('winning a fight offers a card and gold; skipping still pays', () => {
    const r = createRun(6);
    const f = fightWith(r, ['slime'], ['smite']);
    f.foes[0]!.hp = 5;
    play(r, 0);
    expect(r.phase).toBe('reward');
    expect(r.offer!.cards).toHaveLength(3);
    const gold = r.gold + r.offer!.gold;
    const pickId = r.offer!.cards[0]!;
    takeCard(r, pickId);
    expect(r.deck.at(-1)!.id).toBe(pickId);
    expect(r.gold).toBe(gold);
    expect(r.phase).toBe('map');
    expect(r.kills).toBe(1);
  });

  it('upgrades raise numbers, or draw and energy when there are none', () => {
    expect(fx({ id: 'strike', up: true }).dmg).toBe(9);
    expect(fx({ id: 'insight', up: true }).draw).toBe(4);
    expect(fx({ id: 'surge', up: true }).en).toBe(3);
    expect(POOL.every((k) => CARDS[k]!.rare > 0)).toBe(true);
  });

  it('rest heals or upgrades; shops sell and remove', () => {
    const r = createRun(7);
    r.hp = 30;
    r.phase = 'rest';
    rest(r, -1);
    expect(r.hp).toBe(30 + 24);
    r.phase = 'rest';
    rest(r, 0);
    expect(r.deck[0]!.up).toBe(true);
    r.phase = 'shop';
    r.gold = 500;
    r.shop = { cards: ['rage'], relic: 'oak', removed: false };
    expect(buy(r, 0)).toBe(true);
    expect(buy(r, 'relic')).toBe(true);
    expect(r.relics).toContain('oak');
    const n = r.deck.length;
    expect(removeCard(r, 0)).toBe(true);
    expect(removeCard(r, 0)).toBe(false);
    expect(r.deck).toHaveLength(n - 1);
  });

  it('stepping onto a node starts what it holds', () => {
    const r = createRun(8);
    const i = choices(r)[0]!;
    r.map[i]!.kind = 'fight';
    expect(enter(r, i)).toBe(true);
    expect(r.phase).toBe('fight');
    expect(enter(r, i)).toBe(false);
    const q = createRun(9);
    expect(['gold', 'heal', 'upgrade', 'relic', 'hurt']).toContain(mystery(q));
  });

  it('beating the third boss wins the run', () => {
    const r = createRun(10);
    r.act = 2;
    const f = startFight(r, ['titan'], 'boss');
    f.hand = [{ id: 'smite', up: false }];
    f.foes[0]!.hp = 1;
    play(r, 0);
    expect(r.phase).toBe('won');
    expect(score(r)).toBeGreaterThan(5000);
  });
});
