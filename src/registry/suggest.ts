import type { GameMeta } from './kit';

/** A random game, keeping away from the ones in `avoid` (recently played) while others are left. */
export function surprise(games: GameMeta[], avoid: readonly string[], random = Math.random): GameMeta {
  const fresh = games.filter((g) => !avoid.includes(g.id));
  const pool = fresh.length ? fresh : games;
  return pool[Math.floor(random() * pool.length)]!;
}

const groups = (g: GameMeta) => [g.category, ...(g.also ?? [])];

/** How alike two games are: mostly the main group, then shared groups, length and pace. 0 with no group in common. */
export function likeness(a: GameMeta, b: GameMeta): number {
  const shared = groups(a).filter((c) => groups(b).includes(c)).length;
  if (!shared) return 0;
  return (a.category === b.category ? 3 : 0) + shared + (!!a.long === !!b.long ? 1 : 0) + (!!a.realTime === !!b.realTime ? 1 : 0);
}

/**
 * The `count` games most like this one, leaving out recently played ones while there are others.
 * Among equals, those after it in home-screen order come first, so different games lead to different ones.
 */
export function moreLike(games: GameMeta[], game: GameMeta, avoid: readonly string[], count = 3): GameMeta[] {
  const at = games.findIndex((g) => g.id === game.id);
  const rest = [...games.slice(at + 1), ...games.slice(0, Math.max(at, 0))].filter((g) => likeness(game, g) > 0);
  const ranked = rest.sort((a, b) => likeness(game, b) - likeness(game, a)); // stable: keeps that order among equals
  const seen = (g: GameMeta) => avoid.includes(g.id);
  return [...ranked.filter((g) => !seen(g)), ...ranked.filter(seen)].slice(0, count);
}
