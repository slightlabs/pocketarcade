import { describe, expect, it } from 'vitest';
import { advance, apply, buy, clearMatches, collapse, createRun, emptyTally, endTurn, fillBoard, findMatches, findMove, foeFor, N, PER_ACT, skill, skillCost, trySwap, type Gem, type Kind, type Run } from './logic';

const set = (r: Run, kinds: string) => {
  // Rows of letters: s sword, d shield, h heart, m mana, c coin.
  const map: Record<string, Kind> = { s: 'sword', d: 'shield', h: 'heart', m: 'mana', c: 'coin' };
  r.board = kinds.replace(/\s/g, '').split('').map((ch, i): Gem => ({ id: 1000 + i, k: map[ch]!, bomb: false }));
};
const GRID = `
  scdhmsc
  dhmscdh
  mscdhms
  cdhmscd
  hmscdhm
  scdhmsc
  dhmscdh`;

describe('Shardbound', () => {
  it('fresh boards have no ready matches and always a move', () => {
    const r = createRun(3, 'normal');
    for (let k = 0; k < 10; k++) {
      const b = fillBoard(r);
      expect(b).toHaveLength(N * N);
      expect(findMatches(b)).toHaveLength(0);
      expect(findMove(b)).not.toBeNull();
    }
  });

  it('finds runs across and down', () => {
    const r = createRun(1, 'normal');
    set(r, GRID);
    expect(findMatches(r.board)).toHaveLength(0);
    r.board[0] = { ...r.board[0]!, k: 'coin' };
    r.board[2] = { ...r.board[2]!, k: 'coin' };
    expect(findMatches(r.board)).toEqual([[0, 1, 2]]);
  });

  it('only swaps that make a match are allowed', () => {
    const r = createRun(1, 'normal');
    set(r, GRID);
    expect(trySwap(r, 0, 1)).toBe(false);
    expect(trySwap(r, 0, 9)).toBe(false);
    r.board[2] = { ...r.board[2]!, k: 'sword' };
    r.board[8] = { ...r.board[8]!, k: 'sword' };
    // s at 0, s at 8 (row 1 col 1) and s at 2: swapping 1 and 8 lines up 0,1,2.
    expect(trySwap(r, 1, 8)).toBe(true);
    expect(findMatches(r.board).length).toBeGreaterThan(0);
  });

  it('clearing tallies gems, a four-run leaves a bomb, and gravity refills', () => {
    const r = createRun(1, 'normal');
    set(r, GRID);
    for (const i of [0, 1, 2, 3]) r.board[i] = { id: 50 + i, k: 'sword', bomb: false };
    const { tally, cleared } = clearMatches(r, findMatches(r.board), [1]);
    expect(tally.sword).toBe(4);
    expect(cleared).toHaveLength(4);
    expect(r.board[1]!.bomb).toBe(true);
    const falls = collapse(r);
    expect(r.board.every(Boolean)).toBe(true);
    expect(falls.size).toBeGreaterThan(0);
  });

  it('a matched bomb blasts its neighbours', () => {
    const r = createRun(1, 'normal');
    set(r, GRID);
    for (const i of [22, 23, 24]) r.board[i] = { id: 70 + i, k: 'coin', bomb: i === 23 };
    const { cleared } = clearMatches(r, findMatches(r.board));
    expect(cleared.length).toBeGreaterThanOrEqual(9);
  });

  it('swords hurt the monster, hearts heal, shields guard, combos multiply', () => {
    const r = createRun(1, 'normal');
    r.hero.hp = 50;
    const hp = r.foe.hp;
    const t = { ...emptyTally(), sword: 3, heart: 3, shield: 3, mana: 3, coin: 3 };
    const first = apply(r, t, 0);
    expect(r.foe.hp).toBe(hp - first.dmg);
    expect(r.hero.hp).toBe(50 + first.heal);
    expect(r.hero.guard).toBe(first.guard);
    expect(r.hero.mana).toBe(3);
    expect(r.hero.gold).toBe(3);
    expect(apply(r, t, 2).dmg).toBeGreaterThan(first.dmg);
  });

  it('the monster attacks on its countdown, and guard soaks the blow', () => {
    const r = createRun(1, 'normal');
    r.foe = { id: 'slime', hp: 100, max: 100, atk: 20, cd: 2, boss: false };
    r.hero.guard = 8;
    expect(endTurn(r).attack).toBe(0);
    const res = endTurn(r);
    expect(res.blocked).toBe(8);
    expect(res.attack).toBe(12);
    expect(r.hero.hp).toBe(88);
  });

  it('Blaze fires once the meter is full', () => {
    const r = createRun(1, 'normal');
    expect(skill(r)).toBe(0);
    r.hero.mana = skillCost(r);
    const hp = r.foe.hp;
    const dmg = skill(r);
    expect(dmg).toBeGreaterThan(0);
    expect(r.foe.hp).toBe(Math.max(0, hp - dmg));
    expect(r.hero.mana).toBe(0);
  });

  it('winning grants XP and gold, then the journey moves on with merchant stops', () => {
    const r = createRun(1, 'normal');
    r.foe.hp = 0;
    expect(endTurn(r).won).toBe(true);
    expect(r.phase).toBe('won');
    expect(r.hero.gold).toBeGreaterThan(0);
    advance(r);
    expect(r.fight).toBe(1);
    expect(r.phase).toBe('battle');
    r.foe.hp = 0;
    endTurn(r);
    advance(r);
    expect(r.phase).toBe('shop');
    r.hero.gold = 1000;
    expect(buy(r, 'blade')).toBe(true);
    expect(r.hero.atk).toBe(4);
  });

  it('each act ends with a boss; losing all HP ends the run', () => {
    const r = createRun(1, 'normal');
    expect(foeFor(0, PER_ACT - 1, 'normal', r).boss).toBe(true);
    expect(foeFor(2, PER_ACT - 1, 'normal', r).id).toBe('dragon');
    expect(foeFor(0, 0, 'hard', { seed: 5 }).hp).toBeGreaterThan(foeFor(0, 0, 'easy', { seed: 5 }).hp);
    r.hero.hp = 1;
    r.hero.guard = 0;
    r.turn = r.foe.cd - 1;
    expect(endTurn(r).lost).toBe(true);
    expect(r.phase).toBe('over');
  });
});
