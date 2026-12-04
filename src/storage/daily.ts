import { readJSON, writeJSON } from './safeStorage';

/** Which daily puzzles were finished on which day: { 'YYYY-MM-DD': ['sudoku', …] }. */
type Done = Record<string, string[]>;
const KEY = 'dailyDone';

export function markDailyDone(day: string, gameId: string): void {
  const all = readJSON<Done>(KEY, {});
  const list = all[day] ?? [];
  if (list.includes(gameId)) return;
  all[day] = [...list, gameId];
  writeJSON(KEY, all);
}

export function dailyDoneOn(day: string): string[] {
  const list = readJSON<Done>(KEY, {})[day];
  return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
}

/** Every day with at least one finished daily puzzle. */
export function allDailyDone(): Done {
  return readJSON<Done>(KEY, {});
}
