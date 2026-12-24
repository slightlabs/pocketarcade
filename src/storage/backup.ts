import { getAllScores } from './scores';
import { renameValues } from './renames';
import { dumpAll, readJSON, replaceAll } from './safeStorage';

/**
 * Backups: everything PocketArcade stores, as one JSON file the player keeps.
 * The file never leaves the device unless the player moves it.
 */
interface BackupFile {
  app: 'pocketarcade';
  /** Format of this file. Older formats must stay readable. */
  format: 1;
  /** When it was made, ISO 8601. */
  saved: string;
  data: Record<string, unknown>;
}

export interface Backup {
  saved: Date;
  /** Raw JSON text by storage key, ready to store. */
  values: Record<string, string>;
  /** Games with at least one best score, to describe the backup. */
  scores: number;
}

/** Larger than all of localStorage can be. */
export const MAX_BACKUP_BYTES = 20_000_000;

export function makeBackup(now = new Date()): string {
  const data: [string, unknown][] = [];
  for (const [k, raw] of Object.entries(dumpAll())) {
    try {
      data.push([k, JSON.parse(raw)]);
    } catch {
      // A damaged value is no use in a backup.
    }
  }
  const file: BackupFile = { app: 'pocketarcade', format: 1, saved: now.toISOString(), data: Object.fromEntries(data) };
  return JSON.stringify(file);
}

export const backupName = (now = new Date()): string => `pocketarcade-backup-${now.toISOString().slice(0, 10)}.json`;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

const gamesIn = (scores: unknown): number => (isObject(scores) ? new Set(Object.keys(scores).map((k) => k.split(':')[0])).size : 0);

/** How many games have a best score on this device now. */
export const gamesWithScores = (): number => gamesIn(getAllScores());

/** Check a chosen file's text. Returns null if it isn't a backup this version can read. */
export function readBackup(text: string): Backup | null {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(file) || file.app !== 'pocketarcade' || file.format !== 1 || !isObject(file.data) || typeof file.saved !== 'string') return null;
  const saved = new Date(file.saved);
  if (Number.isNaN(saved.getTime())) return null;
  // The shared stores must have the right shape, or every page that reads them would break.
  const { scores, progress, preferences } = file.data;
  if (scores !== undefined && !(isObject(scores) && Object.values(scores).every((n) => typeof n === 'number'))) return null;
  if (progress !== undefined && !(isObject(progress) && Object.values(progress).every(Array.isArray))) return null;
  if (preferences !== undefined && !isObject(preferences)) return null;
  const values = Object.fromEntries(Object.entries(file.data).map(([k, v]) => [k, JSON.stringify(v)]));
  return { saved, values, scores: gamesIn(scores) };
}

/** Replace everything on this device with a backup. Returns false, changing nothing, if it doesn't fit. */
export function restoreBackup(b: Backup): boolean {
  return replaceAll(renameValues(b.values)); // it may be from before a game was renamed
}

/** When the player last saved a backup on this device, if ever. */
export function lastBackup(): Date | null {
  const v = readJSON<unknown>('backup:last', null);
  const d = typeof v === 'string' ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}
