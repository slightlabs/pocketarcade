/**
 * LocalStorage wrapper that never throws. If storage is unavailable
 * (private mode, disabled cookies, quota exceeded) it falls back to memory
 * so the app keeps working for the current session.
 */
const PREFIX = 'pocketarcade:v1:';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

function memoryStore(): KeyValueStore {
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

function probe(store: KeyValueStore | undefined): store is KeyValueStore {
  if (!store) return false;
  try {
    const k = `${PREFIX}__probe__`;
    store.setItem(k, '1');
    store.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

let backing: KeyValueStore;
let persistent: boolean;
/** Values that could not be saved (storage full), kept for this session on top of what is stored. */
let unsaved = new Map<string, string>();

const listeners = new Set<() => void>();
function setUnsaved(change: () => void): void {
  const before = unsaved.size > 0;
  change();
  // Later, because a save can happen while React is rendering.
  if (unsaved.size > 0 !== before) queueMicrotask(() => listeners.forEach((l) => l()));
}

/** Be told when storageState() changes. Returns a function that stops it. */
export function onStorageState(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function initStorage(store?: KeyValueStore): void {
  let candidate = store;
  if (!candidate) {
    try {
      candidate = globalThis.localStorage;
    } catch {
      candidate = undefined;
    }
  }
  persistent = probe(candidate);
  backing = persistent ? candidate! : memoryStore();
  setUnsaved(() => (unsaved = new Map()));
}

initStorage();

/** True when data will survive a reload. */
export const isPersistent = (): boolean => storageState() === 'ok';

/** 'blocked': the browser allows no storage at all. 'full': the latest saves did not fit. */
export const storageState = (): 'ok' | 'full' | 'blocked' => (!persistent ? 'blocked' : unsaved.size > 0 ? 'full' : 'ok');

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = unsaved.get(PREFIX + key) ?? backing.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  const k = PREFIX + key;
  let raw: string;
  try {
    raw = JSON.stringify(value);
  } catch {
    return;
  }
  try {
    backing.setItem(k, raw);
    setUnsaved(() => unsaved.delete(k));
  } catch {
    // Quota exceeded or storage revoked mid-session: keep this value in memory, and everything
    // stored before stays readable. The next save tries the real storage again.
    setUnsaved(() => unsaved.set(k, raw));
  }
}

export function removeKey(key: string): void {
  setUnsaved(() => unsaved.delete(PREFIX + key));
  try {
    backing.removeItem(PREFIX + key);
  } catch {
    // Storage revoked: nothing to remove.
  }
}

/** Every stored value, without the key prefix, including any that didn't fit in storage. */
export function dumpAll(): Record<string, string> {
  const out: [string, string][] = [];
  try {
    for (let i = 0; i < backing.length; i++) {
      const k = backing.key(i);
      const v = k?.startsWith(PREFIX) ? backing.getItem(k) : null;
      if (k && v !== null) out.push([k.slice(PREFIX.length), v]);
    }
  } catch {
    // Storage revoked: only what is in memory.
  }
  for (const [k, v] of unsaved) out.push([k.slice(PREFIX.length), v]);
  return Object.fromEntries(out);
}

/** Replace everything with these values. If they don't all fit, puts the old ones back and returns false. */
export function replaceAll(values: Record<string, string>): boolean {
  const before = dumpAll();
  const write = (all: Record<string, string>) => {
    clearAll();
    for (const [k, v] of Object.entries(all)) backing.setItem(PREFIX + k, v);
  };
  try {
    write(values);
    return true;
  } catch {
    clearAll();
    for (const [k, v] of Object.entries(before)) {
      try {
        backing.setItem(PREFIX + k, v);
      } catch {
        setUnsaved(() => unsaved.set(PREFIX + k, v));
      }
    }
    return false;
  }
}

/** Remove every PocketArcade key (leaves other sites' data alone). */
export function clearAll(): void {
  setUnsaved(() => unsaved.clear());
  try {
    const keys: string[] = [];
    for (let i = 0; i < backing.length; i++) {
      const k = backing.key(i);
      if (k?.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => backing.removeItem(k));
  } catch {
    // ignore
  }
}
