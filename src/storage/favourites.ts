import { readJSON, writeJSON } from './safeStorage';

const KEY = 'favourites';

/** Game ids the player starred, newest first. */
export function getFavourites(): string[] {
  const v = readJSON<unknown>(KEY, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export const isFavourite = (gameId: string): boolean => getFavourites().includes(gameId);

/** Star a game, or remove its star. Returns whether it is starred now. */
export function toggleFavourite(gameId: string): boolean {
  const rest = getFavourites().filter((id) => id !== gameId);
  const on = rest.length === getFavourites().length;
  writeJSON(KEY, on ? [gameId, ...rest] : rest);
  return on;
}
