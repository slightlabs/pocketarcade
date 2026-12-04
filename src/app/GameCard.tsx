import { localized, type GameMeta } from '../registry';
import { href } from './router';
import { locale, t } from './strings';

export function GameCard({ game: entry, best, featured = false }: { game: GameMeta; best: number; featured?: boolean }) {
  const game = localized(entry, locale);
  return (
    <article className={`game-card${featured ? ' featured' : ''}`}>
      {/* The title is the link; its ::after covers the card so all of it is tappable. */}
      <div className="card-link">
        <div className="preview">{game.preview}</div>
        <div className="card-body">
          {featured && <p className="eyebrow">{t.gameOfTheDay}</p>}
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
    </article>
  );
}
