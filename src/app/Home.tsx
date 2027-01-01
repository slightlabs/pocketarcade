import { useState } from 'react';
import { CATEGORIES, dailyKey, featuredGame, games, getGame, inCategory, localized, NEW_GAMES, PICKS, runKey, speedFor, variantFor, type Category, type GameMeta } from '../registry';
import { surprise } from '../registry/suggest';
import { getBestScore } from '../storage/scores';
import { getFavourites } from '../storage/favourites';
import { getRecentGames } from '../storage/recent';
import { dayKey, getStreak, playedToday } from '../storage/streaks';
import { dailyGames, isDailyDone } from './dailyStatus';
import { GameCard } from './GameCard';
import { Preview } from './Preview';
import { href } from './router';
import { locale, t } from './strings';
import { usePreferences } from './preferences';

type Filter = 'all' | Category;
type Length = 'all' | 'quick' | 'long';

/** Lower-case and strip accents, so "puzle" finds "Puzle" and "cafe" finds "café". */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Today's puzzles: games with a daily mode, plus Prism, whose puzzle is always the day's. */
function DailyPuzzles() {
  const today = dayKey(new Date());
  const entries = dailyGames().map((g) => ({
    game: localized(g, locale),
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
            <a className={`daily-card${done ? ' done' : ''}`} href={link}>
              <span className="daily-preview" aria-hidden="true">
                <Preview id={game.id} />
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

/** Our best games, for people who don't know where to begin. */
function Picks() {
  const list = PICKS.map(getGame).filter((g): g is NonNullable<typeof g> => !!g);
  return (
    <section aria-labelledby="picks-h" className="daily">
      <div className="section-head">
        <h2 id="picks-h">{t.picks}</h2>
      </div>
      <ul className="daily-list">
        {list.map((g) => (
          <li key={g.id}>
            <a className="daily-card" href={g.daily ? href.daily(g.id) : href.play(g.id)}>
              <span className="daily-preview" aria-hidden="true">
                <Preview id={g.id} />
              </span>
              <span className="daily-title">{localized(g, locale).title}</span>
              <span className="daily-state small">{g.daily ? t.dailyPuzzle : (t.categories[g.category] ?? g.category)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A row of links to games, with best scores; nothing when the list is empty. */
function GameChips({ id, heading, list, bestOf }: { id: string; heading: string; list: GameMeta[]; bestOf: (g: GameMeta) => number }) {
  if (!list.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{heading}</h2>
      <ul className="recent-list one-row">
        {list.map((g) => (
          <li key={g.id}>
            <a className="chip" href={href.play(g.id)}>
              {g.title}
              {bestOf(g) > 0 && <span className="muted"> · {t.best} {bestOf(g)}</span>}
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
  const [length, setLength] = useState<Length>('all');
  const [query, setQuery] = useState('');
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((n) => n + 1);
  // Best score at the difficulty / board size the player last chose.
  const bestOf = (g: GameMeta) => getBestScore(runKey(g, variantFor(g, prefs.variants), speedFor(g, prefs.speed)));
  const featured = featuredGame();
  const streak = getStreak('play');
  const doneToday = playedToday('play');
  const named = (ids: string[]) =>
    ids
      .map(getGame)
      .filter((g): g is NonNullable<typeof g> => !!g)
      .map((g) => localized(g, locale));
  const recent = named(getRecentGames());
  const favourites = named(getFavourites());
  const fits = (g: GameMeta) => length === 'all' || (length === 'long') === !!g.long;
  const groups = CATEGORIES.filter((c) => filter === 'all' || c.id === filter)
    .map((c) => ({ ...c, list: games.filter((g) => inCategory(g, c.id) && fits(g)) }))
    .filter((c) => c.list.length > 0);
  const q = fold(query.trim());
  const found = q
    ? games.filter((g) => {
        const l = localized(g, locale);
        const cats = [g.category, ...(g.also ?? [])].map((c) => t.categories[c] ?? c).join(' ');
        return fits(g) && fold(`${l.title} ${g.title} ${l.description} ${cats}`).includes(q);
      })
    : [];
  const fresh = NEW_GAMES.map(getGame).filter((g): g is NonNullable<typeof g> => !!g);

  return (
    <main id="main" className="home">
      <section className="hero" aria-labelledby="tagline">
        <h1 id="tagline">{t.tagline}</h1>
        <p className="muted">{t.homeIntro}</p>
        <p className="surprise">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              location.hash = href.play(surprise(games, getRecentGames()).id);
            }}
          >
            <span aria-hidden="true">🎲</span> {t.surprise}
          </button>
        </p>
        {streak.count > 0 && (
          <p className={`streak${doneToday ? ' done' : ''}`}>
            <strong>{t.streak(streak.count)}</strong>
            <span className="muted"> · {doneToday ? t.streakDone : t.streakKeep}</span>
            {streak.best > streak.count && <span className="muted"> · {t.streakBest(streak.best)}</span>}
          </p>
        )}
      </section>

      <GameChips id="recent-h" heading={t.continuePlaying} list={recent} bestOf={bestOf} />
      <GameChips id="fav-h" heading={t.favourites} list={favourites} bestOf={bestOf} />

      {/* Newcomers meet our best games first; once they have played, today's puzzles lead. */}
      {recent.length === 0 && <Picks />}
      <DailyPuzzles />
      {recent.length > 0 && <Picks />}

      <section aria-labelledby="new-h">
        <h2 id="new-h">{t.newGames}</h2>
        <ul className="recent-list">
          {fresh.map((g) => (
            <li key={g.id}>
              <a className="chip chip-new" href={href.play(g.id)}>
                {localized(g, locale).title}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label={t.gameOfTheDay}>
        <GameCard game={featured} best={bestOf(featured)} featured onFavourite={refresh} />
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
                  {t.categories[c.id] ?? c.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="finder">
          <input
            type="search"
            className="search"
            aria-label={t.search}
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <fieldset className="filter">
            <legend className="sr-only">{t.lengthLabel}</legend>
            <div className="segmented">
              {(
                [
                  ['all', t.lengthAll],
                  ['quick', t.lengthQuick],
                  ['long', t.lengthLong],
                ] as [Length, string][]
              ).map(([id, label]) => (
                <label key={id} className={length === id ? 'on' : undefined}>
                  <input type="radio" name="game-length" value={id} checked={length === id} onChange={() => setLength(id)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        {q ? (
          <div className="category">
            <h3 className="category-h" aria-live="polite">
              {found.length ? t.matches(found.length) : t.noMatches}
            </h3>
            <div className="game-grid">
              {found.map((g) => (
                <GameCard key={g.id} game={g} best={bestOf(g)} onFavourite={refresh} />
              ))}
            </div>
          </div>
        ) : groups.length === 0 ? (
          <p className="muted">{t.noMatches}</p>
        ) : (
          groups.map((c) => (
            <div key={c.id} className="category">
              <h3 className="category-h">{t.categories[c.id] ?? c.label}</h3>
              <div className="game-grid">
                {c.list.map((g) => (
                  <GameCard key={g.id} game={g} best={bestOf(g)} onFavourite={refresh} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <p className="home-feedback">
        {t.feedback.ask} <a href={href.feedback()}>{t.feedback.askLink} ›</a>
      </p>
    </main>
  );
}
