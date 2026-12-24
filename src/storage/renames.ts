import { dumpAll, removeKey, writeJSON } from './safeStorage';

/** Games whose id changed, old to new. Saved data and old links follow the new id. */
const RENAMED: ReadonlyMap<string, string> = new Map([['pong', 'paddle-tour']]);

/** The id a game has now. */
export const currentId = (id: string): string => RENAMED.get(id) ?? id;

/** Keys such as game, game:hard, stages:game or daily:game. */
const renameKey = (key: string): string => key.split(':').map(currentId).join(':');

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Rename an object's keys. If the new key is there too, the higher number or the newer data stays. */
function renameKeys(all: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(all)) {
    const to = renameKey(key);
    const other = to === key ? undefined : all[to];
    if (to === key) out[key] ??= v;
    else if (typeof v === 'number' && typeof other === 'number') out[to] = Math.max(v, other);
    else out[to] = other ?? v;
  }
  return out;
}

const renameList = (v: unknown): unknown =>
  Array.isArray(v) ? [...new Set(v.map((id: unknown) => (typeof id === 'string' ? currentId(id) : id)))] : v;

function renameValue(key: string, v: unknown): unknown {
  if (key === 'recent' || key === 'favourites') return renameList(v);
  if (!isObject(v)) return v;
  if (key === 'scores' || key === 'progress' || key === 'streaks') return renameKeys(v);
  if (key === 'preferences' && isObject(v.variants)) return { ...v, variants: renameKeys(v.variants) };
  return v;
}

/** Stored values (raw JSON by key) with every old game id replaced. */
export function renameValues(values: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(values)) {
    const to = renameKey(key);
    if (to !== key && to in values) continue;
    try {
      const v: unknown = JSON.parse(raw);
      const next = renameValue(key, v);
      out[to] = next === v ? raw : JSON.stringify(next);
    } catch {
      out[to] = raw; // Damaged: leave it as it is.
    }
  }
  return out;
}

/** Move data saved under an old game id to the new one. Runs at every start; does nothing once moved. */
export function migrateRenamedGames(): void {
  const before = dumpAll();
  const after = renameValues(before);
  for (const [key, raw] of Object.entries(after)) if (before[key] !== raw) writeJSON(key, JSON.parse(raw));
  for (const key of Object.keys(before)) if (!(key in after)) removeKey(key);
}
