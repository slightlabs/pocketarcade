import type { RunRecord } from '../games/shared/contract';
import { readJSON, writeJSON } from './safeStorage';

/** Finished runs per best-score key (game, or game:option), oldest first. Stays on the device. */
type Progress = Record<string, RunRecord[]>;
const KEY = 'progress';
export const MAX_RUNS = 30;

export function getHistory(key: string): RunRecord[] {
  return readJSON<Progress>(KEY, {})[key] ?? [];
}

/** Add a finished run; keeps the most recent MAX_RUNS. Returns the updated history. */
export function addRun(key: string, run: RunRecord): RunRecord[] {
  const all = readJSON<Progress>(KEY, {});
  const runs = [...(all[key] ?? []), run].slice(-MAX_RUNS);
  all[key] = runs;
  writeJSON(KEY, all);
  return runs;
}

/** Forget a game's progress for every option. */
export function clearProgress(gameId: string): void {
  const all = readJSON<Progress>(KEY, {});
  let changed = false;
  for (const key of Object.keys(all)) {
    if (key === gameId || key.startsWith(`${gameId}:`)) {
      delete all[key];
      changed = true;
    }
  }
  if (changed) writeJSON(KEY, all);
}
