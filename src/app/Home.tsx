import { featuredGame, games, getGame, scoreKey, variantFor, type GameMeta } from '../registry';
import { getBestScore } from '../storage/scores';
import { getRecentGames } from '../storage/recent';
import { getStreak, playedToday } from '../storage/streaks';
import { GameCard } from './GameCard';
import { href } from './router';
import { t } from './strings';
import { usePreferences } from './preferences';

export function Home() {
  const { prefs } = usePreferences();
  // Best score at the difficulty / board size the player last chose.
  const bestOf = (g: GameMeta) => getBestScore(scoreKey(g, variantFor(g, prefs.variants)));
  const featured = featuredGame();
  const streak = getStreak('play');
  const doneToday = playedToday('play');
  const recent = getRecentGames()
    .map(getGame)
    .filter((g): g is NonNullable<typeof g> => !!g);

  return (
    <main id="main" className="home">
      <section className="hero" aria-labelledby="tagline">
        <h1 id="tagline">{t.tagline}</h1>
        <p className="muted">Free classic games. No account, no ads — and they keep working offline.</p>
        {streak.count > 0 && (
          <p className={`streak${doneToday ? ' done' : ''}`}>
            <strong>{t.streak(streak.count)}</strong>
            <span className="muted"> · {doneToday ? t.streakDone : t.streakKeep}</span>
            {streak.best > streak.count && <span className="muted"> · {t.streakBest(streak.best)}</span>}
          </p>
        )}
      </section>

      <section aria-label={t.gameOfTheDay}>
        <GameCard game={featured} best={bestOf(featured)} featured />
      </section>

      {recent.length > 0 && (
        <section aria-labelledby="recent-h">
          <h2 id="recent-h">{t.continuePlaying}</h2>
          <ul className="recent-list">
            {recent.map((g) => (
              <li key={g.id}>
                <a className="chip" href={href.play(g.id)}>
                  {g.title}
                  {bestOf(g) > 0 && <span className="muted"> · {t.best} {bestOf(g)}</span>}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="all-h">
        <h2 id="all-h">{t.allGames}</h2>
        <div className="game-grid">
          {games.map((g) => (
            <GameCard key={g.id} game={g} best={bestOf(g)} />
          ))}
        </div>
      </section>
    </main>
  );
}
