import { readJSON, writeJSON } from './safeStorage';

const KEY = 'recent';
const MAX = 12;

export function getRecentGames(): string[] {
  const v = readJSON<unknown>(KEY, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export function markPlayed(gameId: string): void {
  writeJSON(KEY, [gameId, ...getRecentGames().filter((id) => id !== gameId)].slice(0, MAX));
}
