import { beforeEach, describe, expect, it } from 'vitest';
import { clearAll, initStorage, isPersistent, type KeyValueStore } from './safeStorage';
import { clearBest, getBestScore, submitScore } from './scores';
import { getRecentGames, markPlayed } from './recent';
import { DEFAULT_PREFERENCES, getPreferences, savePreferences } from './preferences';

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
    submitScore('pong', 30);
    clearBest('snake');
    expect(getBestScore('snake')).toBe(0);
    expect(getBestScore('snake:hard')).toBe(0);
    expect(getBestScore('snake:daily:2026-12-04')).toBe(70);
    expect(getBestScore('snake-two')).toBe(5);
    expect(getBestScore('pong')).toBe(30);
    expect(submitScore('snake', 10)).toBe(true);
  });

  it('tracks recent games, most recent first, without duplicates', () => {
    markPlayed('snake');
    markPlayed('pong');
    markPlayed('snake');
    expect(getRecentGames()).toEqual(['snake', 'pong']);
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
    submitScore('pong', 7);
    expect(getBestScore('pong')).toBe(7);
  });
});
