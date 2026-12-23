import { localized, NEW_GAMES, type GameMeta } from '../registry';
import { FavouriteButton } from './FavouriteButton';
import { Preview } from './Preview';
import { href } from './router';
import { locale, t } from './strings';

export function GameCard({ game: entry, best, featured = false, onFavourite }: { game: GameMeta; best: number; featured?: boolean; onFavourite?: () => void }) {
  const game = localized(entry, locale);
  return (
    <article className={`game-card${featured ? ' featured' : ''}`}>
      {/* The title is the link; its ::after covers the card so all of it is tappable. */}
      <div className="card-link">
        <div className="preview"><Preview id={game.id} /></div>
        <div className="card-body">
          {featured && <p className="eyebrow">{t.gameOfTheDay}</p>}
          {(NEW_GAMES.includes(game.id) || game.long) && (
            <p className="badges">
              {NEW_GAMES.includes(game.id) && <span className="badge badge-new">{t.badgeNew}</span>}
              {game.long && <span className="badge badge-long">{t.badgeLong}</span>}
            </p>
          )}
          <h3>
            <a className="card-title-link" href={href.play(game.id)}>
              {game.title}
            </a>
          </h3>
          <p>{game.description}</p>
          <p className="controls-hint">
            <strong>{t.touch}:</strong> {game.controls.touch}
            <br />
            <strong>{t.keyboard}:</strong> {game.controls.keyboard}
          </p>
          <div className="card-footer">
            <span className="muted small">{best > 0 ? `${t.best}: ${best}` : ' '}</span>
            <span className="btn btn-accent" aria-hidden="true">
              {featured ? t.playNow : t.play}
            </span>
          </div>
        </div>
      </div>
      <FavouriteButton gameId={game.id} title={game.title} onChange={onFavourite} />
    </article>
  );
}
