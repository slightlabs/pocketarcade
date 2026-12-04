import { createRng } from './math';

/** Deterministic seed for "today" in the player's local time zone (YYYYMMDD). */
export function dailySeed(date = new Date()): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

export function dailyLabel(date = new Date()): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** A random number generator that is the same for everyone on a given day ('YYYY-MM-DD'). */
export function dailyRng(day: string, gameId: string): () => number {
  let h = 2166136261;
  for (const ch of `${gameId}:${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return createRng(h >>> 0);
}
