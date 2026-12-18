import { readJSON, writeJSON } from './safeStorage';

/**
 * Stages a player has reached in games with `stages` in their meta, so a game
 * can start from any of them. One entry per best-score key (game, or
 * game:option). Stage 1 is always open and is never stored.
 */
export interface StageSave {
  /** The stage to offer first next time. */
  at: number;
  /** Reached stages, each with the game's snapshot from its start (null if it needs none). */
  open: Record<string, unknown>;
}

const keyOf = (key: string) => `stages:${key}`;

export function getStages(key: string, count: number): StageSave {
  const v = readJSON<Partial<StageSave> | null>(keyOf(key), null);
  const open: Record<string, unknown> = {};
  if (v && typeof v === 'object' && v.open && typeof v.open === 'object') {
    for (const [k, data] of Object.entries(v.open)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= 2 && n <= count) open[n] = data;
    }
  }
  const at = Number(v?.at);
  return { at: at in open ? at : 1, open };
}

/** The stage numbers a player can start from, in order. */
export const openStages = (s: StageSave): number[] => [1, ...Object.keys(s.open).map(Number).sort((a, b) => a - b)];

/** Record that stage `n` was reached, and offer it next time. A newer snapshot replaces an older one. */
export function reachStage(key: string, count: number, n: number, data: unknown = null): StageSave {
  const s = getStages(key, count);
  if (n >= 2 && n <= count) s.open[n] = data;
  s.at = n in s.open ? n : 1;
  writeJSON(keyOf(key), s);
  return s;
}

/** Remember which stage the player chose to start from. */
export function chooseStage(key: string, count: number, n: number): void {
  const s = getStages(key, count);
  const at = n in s.open ? n : 1;
  if (at !== s.at) writeJSON(keyOf(key), { ...s, at });
}
