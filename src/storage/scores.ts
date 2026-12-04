import { readJSON, writeJSON } from './safeStorage';

type Scores = Record<string, number>;
const KEY = 'scores';

export function getBestScore(gameId: string): number {
  return readJSON<Scores>(KEY, {})[gameId] ?? 0;
}

/** Record a score; returns true if it is a new best. */
export function submitScore(gameId: string, score: number): boolean {
  const scores = readJSON<Scores>(KEY, {});
  if (score <= (scores[gameId] ?? 0)) return false;
  scores[gameId] = score;
  writeJSON(KEY, scores);
  return true;
}

/** All stored best scores, keyed by game, game:variant or game:daily:day. */
export function getAllScores(): Readonly<Record<string, number>> {
  return readJSON<Scores>(KEY, {});
}

/**
 * Forget a game's best scores (every difficulty or mode). Daily-puzzle results
 * are kept: they record which days were played, for the calendar.
 */
export function clearBest(gameId: string): void {
  const scores = readJSON<Scores>(KEY, {});
  let changed = false;
  for (const key of Object.keys(scores)) {
    const [id, mode] = key.split(':');
    if (id === gameId && mode !== 'daily') {
      delete scores[key];
      changed = true;
    }
  }
  if (changed) writeJSON(KEY, scores);
}
