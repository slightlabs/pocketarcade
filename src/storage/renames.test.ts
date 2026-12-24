import { beforeEach, describe, expect, it } from 'vitest';
import { readBackup, restoreBackup } from './backup';
import { migrateRenamedGames } from './renames';
import { dumpAll, initStorage, writeJSON, type KeyValueStore } from './safeStorage';

function store(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}
const all = () => Object.fromEntries(Object.entries(dumpAll()).map(([k, v]) => [k, JSON.parse(v)]));

const old = {
  scores: { snake: 5, pong: 30, 'pong:hard': 12 },
  progress: { 'pong:hard': [{ score: 12 }] },
  streaks: { 'game:pong': { count: 2, best: 3, last: '2026-12-24' }, daily: { count: 1, best: 1, last: null } },
  recent: ['chess', 'pong'],
  favourites: ['pong'],
  preferences: { sound: false, variants: { pong: 'hard', snake: 'easy' } },
  'stages:pong': { at: 3, open: { 3: null } },
  'stages:pong:hard': { at: 2, open: { 2: null } },
  'deepdelve:run:warrior': { floor: 7, name: 'pong' },
};
const moved = {
  scores: { snake: 5, 'paddle-tour': 30, 'paddle-tour:hard': 12 },
  progress: { 'paddle-tour:hard': [{ score: 12 }] },
  streaks: { 'game:paddle-tour': { count: 2, best: 3, last: '2026-12-24' }, daily: { count: 1, best: 1, last: null } },
  recent: ['chess', 'paddle-tour'],
  favourites: ['paddle-tour'],
  preferences: { sound: false, variants: { 'paddle-tour': 'hard', snake: 'easy' } },
  'stages:paddle-tour': { at: 3, open: { 3: null } },
  'stages:paddle-tour:hard': { at: 2, open: { 2: null } },
  'deepdelve:run:warrior': { floor: 7, name: 'pong' },
};

describe('renamed games', () => {
  beforeEach(() => initStorage(store()));

  it('moves everything saved under the old id, once', () => {
    for (const [k, v] of Object.entries(old)) writeJSON(k, v);
    migrateRenamedGames();
    expect(all()).toEqual(moved);
    migrateRenamedGames();
    expect(all()).toEqual(moved);
  });

  it('keeps the best of both when an old tab saved again after the move', () => {
    for (const scores of [{ pong: 40, 'paddle-tour': 30 }, { 'paddle-tour': 40, pong: 30 }]) {
      writeJSON('scores', scores);
      writeJSON('recent', ['pong', 'paddle-tour', 'chess']);
      migrateRenamedGames();
      expect(all()).toEqual({ scores: { 'paddle-tour': 40 }, recent: ['paddle-tour', 'chess'] });
    }
  });

  it('moves an older backup when it is restored', () => {
    const b = readBackup(JSON.stringify({ app: 'pocketarcade', format: 1, saved: '2026-12-01T00:00:00Z', data: old }))!;
    expect(restoreBackup(b)).toBe(true);
    expect(all()).toEqual(moved);
  });
});
