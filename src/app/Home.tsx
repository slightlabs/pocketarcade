import { useState } from 'react';
import { CATEGORIES, dailyKey, featuredGame, games, getGame, scoreKey, variantFor, type Category, type GameMeta } from '../registry';
import { getBestScore } from '../storage/scores';
import { getRecentGames } from '../storage/recent';
import { dayKey, getStreak, playedToday } from '../storage/streaks';
import { dailyGames, isDailyDone } from './dailyStatus';
import { GameCard } from './GameCard';
import { href } from './router';
import { t } from './strings';
import { usePreferences } from './preferences';

type Filter = 'all' | Category;

/** Today's puzzles: games with a daily mode, plus Prism, whose puzzle is always the day's. */
function DailyPuzzles() {
  const today = dayKey(new Date());
  const entries = dailyGames().map((g) => ({
    game: g,
    link: href.daily(g.id),
    best: getBestScore(dailyKey(g.id, today)),
    done: isDailyDone(today, g.id),
  }));
  const doneCount = entries.filter((e) => e.done).length;
  const streak = getStreak('daily');
  return (
    <section aria-labelledby="daily-h" className="daily">
      <div className="section-head">
        <h2 id="daily-h">
          {t.dailyHeading} <span className={`daily-count small${doneCount === entries.length ? ' all' : ''}`}>{t.doneCount(doneCount, entries.length)}</span>
        </h2>
        <span className="small">
          {streak.count > 0 && <span className="muted">{t.dailyStreak(streak.count)} · </span>}
          <a href={href.calendar()}>{t.calendarLink} ›</a>
        </span>
      </div>
      <ul className="daily-list">
        {entries.map(({ game, link, best, done }) => (
          <li key={game.id}>
            <a className={`daily-card${done ? ' done' : ''}`} href={link} aria-label={`${t.dailyPuzzle}: ${game.title}${done ? `, ${t.dailyDone(best)}` : ''}`}>
              <span className="daily-preview" aria-hidden="true">
                {game.preview}
              </span>
              <span className="daily-title">{game.title}</span>
              <span className={`daily-state small${done ? ' done' : ''}`}>
                {done ? `✓ ${best > 0 ? t.dailyDone(best) : t.streakDone}` : `${t.dailyPlay} ›`}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Home() {
  const { prefs } = usePreferences();
  const [filter, setFilter] = useState<Filter>('all');
  // Best score at the difficulty / board size the player last chose.
  const bestOf = (g: GameMeta) => getBestScore(scoreKey(g, variantFor(g, prefs.variants)));
  const featured = featuredGame();
  const streak = getStreak('play');
  const doneToday = playedToday('play');
  const recent = getRecentGames()
    .map(getGame)
    .filter((g): g is NonNullable<typeof g> => !!g);
  const groups = CATEGORIES.filter((c) => filter === 'all' || c.id === filter);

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

      <DailyPuzzles />

      <section aria-label={t.gameOfTheDay}>
        <GameCard game={featured} best={bestOf(featured)} featured />
      </section>

      <section aria-label={t.allGames}>
        <div className="section-head">
          <h2>{t.allGames}</h2>
          <fieldset className="filter">
            <legend className="sr-only">{t.filterLabel}</legend>
            <div className="segmented">
              {[{ id: 'all' as Filter, label: t.filterAll }, ...CATEGORIES].map((c) => (
                <label key={c.id} className={filter === c.id ? 'on' : undefined}>
                  <input type="radio" name="game-filter" value={c.id} checked={filter === c.id} onChange={() => setFilter(c.id)} />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        {groups.map((c) => (
          <div key={c.id} className="category">
            <h3 className="category-h">{c.label}</h3>
            <div className="game-grid">
              {games
                .filter((g) => g.category === c.id)
                .map((g) => (
                  <GameCard key={g.id} game={g} best={bestOf(g)} />
                ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
