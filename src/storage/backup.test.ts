import { beforeEach, describe, expect, it } from 'vitest';
import { initStorage, readJSON, writeJSON, type KeyValueStore } from './safeStorage';
import { backupName, gamesWithScores, makeBackup, readBackup, restoreBackup } from './backup';
import { getBestScore, submitScore } from './scores';

/** A store that holds at most `room` characters. */
function store(room = Infinity): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem(k, v) {
      let used = v.length;
      for (const [o, x] of map) if (o !== k) used += x.length;
      if (used > room) throw new Error('QuotaExceededError');
      map.set(k, v);
    },
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

describe('backup', () => {
  beforeEach(() => initStorage(store()));

  it('brings everything back on another device, and removes what was there', () => {
    submitScore('snake', 50);
    submitScore('snake:hard', 5);
    submitScore('paddle-tour', 3);
    writeJSON('deepdelve:run:warrior', { floor: 7, name: 'Zoë' });
    expect(gamesWithScores()).toBe(2);
    const text = makeBackup(new Date('2026-12-24T10:00:00Z'));

    const other = store();
    other.map.set('someone-else', 'keep');
    initStorage(other);
    submitScore('chess', 9);
    const b = readBackup(text)!;
    expect(b.scores).toBe(2);
    expect(b.saved.toISOString()).toBe('2026-12-24T10:00:00.000Z');
    expect(restoreBackup(b)).toBe(true);
    expect(getBestScore('snake')).toBe(50);
    expect(getBestScore('chess')).toBe(0);
    expect(readJSON('deepdelve:run:warrior', null)).toEqual({ floor: 7, name: 'Zoë' });
    expect(other.map.get('someone-else')).toBe('keep');
  });

  it('changes nothing when the backup does not fit', () => {
    writeJSON('big', 'x'.repeat(500));
    submitScore('snake', 50);
    const b = readBackup(makeBackup())!;
    initStorage(store(200));
    submitScore('paddle-tour', 3);
    expect(restoreBackup(b)).toBe(false);
    expect(getBestScore('paddle-tour')).toBe(3);
    expect(getBestScore('snake')).toBe(0);
  });

  it('refuses files that are not backups', () => {
    const file = (over: object) => JSON.stringify({ app: 'pocketarcade', format: 1, saved: '2026-12-24T10:00:00Z', data: {}, ...over });
    expect(readBackup(file({}))).not.toBeNull();
    for (const bad of ['', 'hello', 'null', '[]', '{}', file({ app: 'other' }), file({ format: 2 }), file({ saved: 'x' }), file({ data: [] }), file({ data: { scores: 5 } }), file({ data: { scores: { snake: 'lots' } } }), file({ data: { progress: { snake: 1 } } }), file({ data: { preferences: [] } })])
      expect(readBackup(bad), bad).toBeNull();
  });

  it('names the file by day', () => {
    expect(backupName(new Date('2026-12-24T10:00:00Z'))).toBe('pocketarcade-backup-2026-12-24.json');
  });
});
