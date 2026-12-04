import { createRng } from './math';

/** Deterministic seed for "today" in the player's local time zone (YYYYMMDD). */
export function dailySeed(date = new Date()): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

export function dailyLabel(date = new Date()): string {
  return date.toLocaleDateString((typeof document !== 'undefined' && document.documentElement.lang) || undefined, { month: 'short', day: 'numeric' });
}

/** A random number generator that is the same for everyone on a given day ('YYYY-MM-DD'). */
export function dailyRng(day: string, gameId: string): () => number {
  let h = 2166136261;
  for (const ch of `${gameId}:${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return createRng(h >>> 0);
}

/** Parse 'YYYY-MM-DD' as a local date (midnight), or null if it isn't one. */
export function parseDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]) ? d : null;
}

/** The earliest day the daily calendar offers. */
export const FIRST_DAY = '2026-01-01';
