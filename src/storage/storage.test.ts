import { beforeEach, describe, expect, it } from 'vitest';
import { clearAll, initStorage, isPersistent, onStorageState, storageState, type KeyValueStore } from './safeStorage';
import { clearBest, getBestScore, submitScore } from './scores';
import { getFavourites, toggleFavourite } from './favourites';
import { getRecentGames, markPlayed } from './recent';
import { DEFAULT_PREFERENCES, getPreferences, savePreferences } from './preferences';
import { addRun, clearProgress, getHistory, MAX_RUNS } from './progress';

function fakeStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

describe('storage', () => {
  let store: ReturnType<typeof fakeStore>;
  beforeEach(() => {
    store = fakeStore();
    initStorage(store);
  });

  it('keeps the best score only', () => {
    expect(getBestScore('snake')).toBe(0);
    expect(submitScore('snake', 50)).toBe(true);
    expect(submitScore('snake', 30)).toBe(false);
    expect(getBestScore('snake')).toBe(50);
  });

  it('forgets one game\'s best scores and leaves the rest alone', () => {
    submitScore('snake', 50);
    submitScore('snake:hard', 20);
    submitScore('snake:daily:2026-12-04', 70);
    submitScore('snake-two', 5);
    submitScore('paddle-tour', 30);
    clearBest('snake');
    expect(getBestScore('snake')).toBe(0);
    expect(getBestScore('snake:hard')).toBe(0);
    expect(getBestScore('snake:daily:2026-12-04')).toBe(70);
    expect(getBestScore('snake-two')).toBe(5);
    expect(getBestScore('paddle-tour')).toBe(30);
    expect(submitScore('snake', 10)).toBe(true);
  });

  it('tracks recent games, most recent first, without duplicates', () => {
    markPlayed('snake');
    markPlayed('paddle-tour');
    markPlayed('snake');
    expect(getRecentGames()).toEqual(['snake', 'paddle-tour']);
  });

  it('stars and unstars favourites, newest first', () => {
    expect(toggleFavourite('snake')).toBe(true);
    expect(toggleFavourite('chess')).toBe(true);
    expect(getFavourites()).toEqual(['chess', 'snake']);
    expect(toggleFavourite('snake')).toBe(false);
    expect(getFavourites()).toEqual(['chess']);
  });

  it('forgets slow-mode scores with the rest', () => {
    submitScore('snake:slow75', 5);
    submitScore('snake:hard:slow50', 5);
    clearBest('snake');
    expect(getBestScore('snake:slow75') + getBestScore('snake:hard:slow50')).toBe(0);
  });

  it('merges stored preferences with defaults', () => {
    expect(getPreferences()).toEqual(DEFAULT_PREFERENCES);
    savePreferences({ ...DEFAULT_PREFERENCES, sound: false });
    expect(getPreferences().sound).toBe(false);
  });

  it('survives corrupt data', () => {
    store.map.set('pocketarcade:v1:scores', '{not json');
    expect(getBestScore('snake')).toBe(0);
  });

  it('clears only its own keys', () => {
    store.map.set('other-app', 'keep');
    submitScore('snake', 10);
    clearAll();
    expect(store.map.get('other-app')).toBe('keep');
    expect(getBestScore('snake')).toBe(0);
  });

  it('falls back to memory when storage throws', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {},
      key: () => null,
      length: 0,
    };
    initStorage(broken);
    expect(isPersistent()).toBe(false);
    submitScore('paddle-tour', 7);
    expect(getBestScore('paddle-tour')).toBe(7);
  });
});

describe('full storage', () => {
  it('keeps stored data readable, holds new saves in memory and recovers', async () => {
    const store = fakeStore();
    let full = false;
    const set = store.setItem;
    store.setItem = (k, v) => {
      if (full) throw new Error('QuotaExceededError');
      set(k, v);
    };
    initStorage(store);
    submitScore('snake', 50);
    markPlayed('snake');
    let calls = 0;
    const stop = onStorageState(() => calls++);
    full = true;
    submitScore('paddle-tour', 7);
    expect(storageState()).toBe('full');
    expect(getBestScore('paddle-tour')).toBe(7);
    expect(getBestScore('snake')).toBe(50);
    expect(getRecentGames()).toEqual(['snake']);
    full = false;
    submitScore('paddle-tour', 9);
    expect(storageState()).toBe('ok');
    expect(JSON.parse(store.map.get('pocketarcade:v1:scores')!)).toEqual({ snake: 50, 'paddle-tour': 9 });
    full = true;
    submitScore('paddle-tour', 11);
    await Promise.resolve();
    expect(calls).toBeGreaterThan(0);
    stop();
    clearAll();
    expect(getBestScore('paddle-tour')).toBe(0);
    expect(storageState()).toBe('ok');
  });
});

describe('progress history', () => {
  beforeEach(() => initStorage(fakeStore()));

  it('keeps the most recent runs per key, oldest first', () => {
    for (let i = 1; i <= MAX_RUNS + 5; i++) addRun('quick-sums:tables', { day: '2026-12-05', score: i, stats: { correct: i } });
    const runs = getHistory('quick-sums:tables');
    expect(runs).toHaveLength(MAX_RUNS);
    expect(runs[0]!.score).toBe(6);
    expect(runs[runs.length - 1]!.stats.correct).toBe(MAX_RUNS + 5);
    expect(getHistory('quick-sums')).toEqual([]);
  });

  it('forgets one game, every option, and nothing else', () => {
    const run = { day: '2026-12-05', score: 1, stats: {} };
    addRun('quick-sums', run);
    addRun('quick-sums:tables', run);
    addRun('quick-sums-2', run);
    addRun('pattern-sense', run);
    clearProgress('quick-sums');
    expect(getHistory('quick-sums')).toEqual([]);
    expect(getHistory('quick-sums:tables')).toEqual([]);
    expect(getHistory('quick-sums-2')).toHaveLength(1);
    expect(getHistory('pattern-sense')).toHaveLength(1);
    clearAll();
    expect(getHistory('pattern-sense')).toEqual([]);
  });
});
