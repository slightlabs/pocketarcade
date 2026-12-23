import { useState } from 'react';
import { isFavourite, toggleFavourite } from '../storage/favourites';
import { t } from './strings';

/** A star that adds a game to the player's favourites. `title` is the game's name, for screen readers. */
export function FavouriteButton({ gameId, title, onChange }: { gameId: string; title: string; onChange?: () => void }) {
  const [, redraw] = useState(0);
  const on = isFavourite(gameId);
  return (
    <button
      type="button"
      className={`fav-btn${on ? ' on' : ''}`}
      aria-pressed={on}
      aria-label={t.favourite(title)}
      title={t.favourite(title)}
      onClick={() => {
        toggleFavourite(gameId);
        redraw((n) => n + 1);
        onChange?.();
      }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.200-.9z" />
      </svg>
    </button>
  );
}
