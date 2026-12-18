import { beforeEach, describe, expect, it } from 'vitest';
import { clearAll, writeJSON } from './safeStorage';
import { chooseStage, getStages, openStages, reachStage } from './stages';

describe('stages', () => {
  beforeEach(clearAll);

  it('starts with only stage 1 open', () => {
    expect(openStages(getStages('g', 5))).toEqual([1]);
    expect(getStages('g', 5).at).toBe(1);
  });

  it('opens reached stages per option and offers the latest', () => {
    reachStage('g', 12, 2);
    reachStage('g', 12, 10);
    expect(openStages(getStages('g', 12))).toEqual([1, 2, 10]);
    expect(getStages('g', 12).at).toBe(10);
    expect(openStages(getStages('g:hard', 12))).toEqual([1]);
  });

  it('keeps a copy of the snapshot, not a live reference', () => {
    const run = { coins: 5 };
    reachStage('g', 5, 2, run);
    run.coins = 0;
    expect(getStages('g', 5).open[2]).toEqual({ coins: 5 });
  });

  it('keeps reached stages after finishing or choosing an earlier one', () => {
    reachStage('g', 5, 2);
    reachStage('g', 5, 3);
    reachStage('g', 5, 1); // finished: back to the start
    expect(getStages('g', 5).at).toBe(1);
    chooseStage('g', 5, 2);
    expect(getStages('g', 5).at).toBe(2);
    chooseStage('g', 5, 4); // never reached
    expect(getStages('g', 5).at).toBe(1);
    expect(openStages(getStages('g', 5))).toEqual([1, 2, 3]);
  });

  it('ignores broken data and stages that do not exist', () => {
    writeJSON('stages:g', { at: 9, open: { 2: null, 9: null, x: 1, 1.5: 1 } });
    expect(openStages(getStages('g', 5))).toEqual([1, 2]);
    expect(getStages('g', 5).at).toBe(1);
    writeJSON('stages:g', 'nope');
    expect(openStages(getStages('g', 5))).toEqual([1]);
  });
});
