import { describe, expect, it } from 'vitest';
import { BENCH, buy, buyXp, cap, COLS, createRun, enemyArmy, families, famLevel, income, KIND, move, nextRound, onBoard, reroll, ROUNDS, sell, startBattle, stepBattle, type Run } from './logic';

const fightOut = (r: Run) => {
  for (let k = 0; k < 3000 && r.phase === 'battle'; k++) stepBattle(r, 1 / 30);
};

describe('Brambleborn', () => {
  it('starts in the shop with gold and five offers from the first tier', () => {
    const r = createRun(3, 'normal');
    expect(r.phase).toBe('shop');
    expect(r.gold).toBe(6);
    expect(r.shop.every((k) => k && KIND[k]!.tier === 1)).toBe(true);
  });

  it('buying puts a creature on the bench; three alike merge into a two-star', () => {
    const r = createRun(3, 'normal');
    r.gold = 10;
    r.shop = ['rabbit', 'rabbit', 'rabbit', 'otter', null];
    expect(buy(r, 0).ok).toBe(true);
    expect(buy(r, 1).merged).toBeNull();
    const res = buy(r, 2);
    expect(res.merged).toBe('rabbit');
    expect(r.bench.filter(Boolean)).toEqual([expect.objectContaining({ kind: 'rabbit', star: 2 })]);
    expect(r.gold).toBe(7);
  });

  it('a full bench still accepts a buy that completes a merge', () => {
    const r = createRun(3, 'normal');
    r.gold = 10;
    const kinds = ['newt', 'newt', 'otter', 'puffcap', 'badger', 'heron'];
    for (let i = 0; i < BENCH; i++) r.bench[i] = { id: 50 + i, kind: kinds[i]!, star: 1 };
    r.shop = ['newt', 'hedgehog', null, null, null];
    expect(buy(r, 1).ok).toBe(false);
    expect(buy(r, 0).merged).toBe('newt');
    expect(r.bench).toHaveLength(BENCH);
  });

  it('the field holds level + 1 creatures', () => {
    const r = createRun(3, 'normal');
    r.bench[0] = { id: 1, kind: 'otter', star: 1 };
    r.bench[1] = { id: 2, kind: 'newt', star: 1 };
    r.bench[2] = { id: 3, kind: 'rabbit', star: 1 };
    expect(move(r, { where: 'bench', i: 0 }, { where: 'board', i: 0 })).toBe(true);
    expect(move(r, { where: 'bench', i: 1 }, { where: 'board', i: 1 })).toBe(true);
    expect(move(r, { where: 'bench', i: 2 }, { where: 'board', i: 2 })).toBe(false);
    // Swapping is always fine.
    expect(move(r, { where: 'bench', i: 2 }, { where: 'board', i: 0 })).toBe(true);
    expect(r.bench[2]!.kind).toBe('otter');
    expect(onBoard(r)).toHaveLength(cap(r));
  });

  it('levels up with xp, rerolls and sells', () => {
    const r = createRun(3, 'normal');
    r.gold = 20;
    expect(buyXp(r)).toBe(true);
    expect(r.level).toBe(2);
    const before = [...r.shop];
    expect(reroll(r)).toBe(true);
    expect(r.gold).toBe(15);
    expect(r.shop).not.toEqual(before);
    r.bench[0] = { id: 9, kind: 'stag', star: 2 };
    expect(sell(r, 'bench', 0)).toBe(8);
  });

  it('family bonuses count distinct kinds', () => {
    const f = families([{ kind: 'rabbit' }, { kind: 'rabbit' }, { kind: 'badger' }, { kind: 'otter' }]);
    expect(f.beast).toBe(2);
    expect(f.tide).toBe(1);
    expect(famLevel(f.beast)).toBe(1);
    expect(famLevel(4)).toBe(2);
  });

  it('enemy armies grow with the rounds, and bosses are bigger', () => {
    const r = createRun(3, 'normal');
    const early = enemyArmy(r).length;
    r.round = 9;
    const mid = enemyArmy(r).length;
    r.round = 10;
    expect(mid).toBeGreaterThan(early);
    expect(enemyArmy(r).length).toBeGreaterThan(mid);
    expect(new Set(enemyArmy(r).map((e) => e.slot)).size).toBe(enemyArmy(r).length);
  });

  it('a strong band wins a battle; winning pays more and keeps your health', () => {
    const r = createRun(3, 'normal');
    r.level = 4;
    for (let i = 0; i < 5; i++) r.board[i] = { id: i + 1, kind: 'bear', star: 3 };
    startBattle(r);
    expect(r.fighters.length).toBeGreaterThan(5);
    fightOut(r);
    expect(r.phase).toBe('result');
    expect(r.lastWon).toBe(true);
    expect(r.hp).toBe(30);
    expect(income(r).win).toBe(1);
    const gold = r.gold;
    nextRound(r);
    expect(r.round).toBe(2);
    expect(r.gold).toBeGreaterThan(gold);
  });

  it('an empty field loses and costs health; no health ends the run', () => {
    const r = createRun(3, 'normal');
    startBattle(r);
    fightOut(r);
    expect(r.lastWon).toBe(false);
    expect(r.hp).toBeLessThan(30);
    r.hp = 0;
    nextRound(r);
    expect(r.phase).toBe('lost');
  });

  it('winning the last round wins the run', () => {
    const r = createRun(3, 'easy');
    r.round = ROUNDS;
    r.level = 8;
    for (let i = 0; i < 9; i++) r.board[i % (COLS * 3)] = { id: i + 1, kind: i % 2 ? 'bear' : 'phoenix', star: 3 };
    startBattle(r);
    fightOut(r);
    expect(r.lastWon).toBe(true);
    nextRound(r);
    expect(r.phase).toBe('won');
  });
});
