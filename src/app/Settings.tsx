import { useState } from 'react';
import { clearAll, isPersistent } from '../storage/safeStorage';
import { DEFAULT_PREFERENCES } from '../storage/preferences';
import { clearBest, getAllScores } from '../storage/scores';
import { games, type GameMeta } from '../registry';
import { canVibrate } from '../games/shared/sound';
import { usePreferences } from './preferences';
import { href } from './router';
import { t } from './strings';

/** Games with a best score, and a short summary such as "Normal 300 · Hard 120". */
function bestScores(): { game: GameMeta; summary: string }[] {
  const scores = getAllScores();
  return games.flatMap((game) => {
    const choices = game.variants?.choices ?? [{ id: '', label: '' }];
    const parts = choices.flatMap((c) => {
      const key = !game.variants || c.id === game.variants.default ? game.id : `${game.id}:${c.id}`;
      const v = scores[key];
      return v ? [c.label ? `${c.label}: ${v.toLocaleString()}` : v.toLocaleString()] : [];
    });
    return parts.length ? [{ game, summary: parts.join(' · ') }] : [];
  });
}

function BestScores() {
  const [, setVersion] = useState(0);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [forgot, setForgot] = useState('');
  const list = bestScores();

  return (
    <section className="danger-zone" aria-labelledby="best-h">
      <h2 id="best-h">Best scores</h2>
      <p role="status" className={forgot ? '' : 'sr-only'}>
        {forgot && `Forgot your best scores for ${forgot}.`}
      </p>
      {list.length === 0 ? (
        <p className="muted">No best scores yet. Play a game and they will show up here.</p>
      ) : (
        <ul className="score-list">
          {list.map(({ game, summary }) => (
            <li key={game.id}>
              <span>
                <strong>{game.title}</strong>
                <span className="muted small">{summary}</span>
              </span>
              {confirming === game.id ? (
                <span className="row">
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      clearBest(game.id);
                      setConfirming(null);
                      setForgot(game.title);
                      setVersion((v) => v + 1);
                    }}
                  >
                    Yes, forget
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    ref={(el) => el?.focus()}
                    onClick={() => setConfirming(null)}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-label={`Forget best score for ${game.title}…`}
                  onClick={() => {
                    setConfirming(game.id);
                    setForgot('');
                  }}
                >
                  Forget…
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Settings() {
  const { prefs, update } = usePreferences();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <main id="main" className="page">
      <h1>{t.settings}</h1>

      {!isPersistent() && <p className="notice">{t.storageUnavailable}</p>}

      <form className="settings" onSubmit={(e) => e.preventDefault()}>
        <label className="setting">
          <span>
            <strong>Sound effects</strong>
            <span className="muted small">Short synthesized beeps during play.</span>
          </span>
          <input type="checkbox" checked={prefs.sound} onChange={(e) => update({ sound: e.target.checked })} />
        </label>

        <label className="setting">
          <span>
            <strong>Motion</strong>
            <span className="muted small">Reduce interface animations.</span>
          </span>
          <select
            value={prefs.motion}
            onChange={(e) => update({ motion: e.target.value as typeof prefs.motion })}
          >
            <option value="system">Follow system</option>
            <option value="reduced">Reduced</option>
            <option value="full">Full</option>
          </select>
        </label>

        {canVibrate() && (
          <label className="setting">
            <span>
              <strong>Vibration</strong>
              <span className="muted small">Short buzzes when you score, lose a life or finish.</span>
            </span>
            <input
              type="checkbox"
              checked={prefs.vibration}
              onChange={(e) => update({ vibration: e.target.checked })}
            />
          </label>
        )}

        <label className="setting">
          <span>
            <strong>On-screen arrow pad</strong>
            <span className="muted small">Arrow buttons for Snake and Tile Fuse on touch screens. Swiping always works.</span>
          </span>
          <input type="checkbox" checked={prefs.showDpad} onChange={(e) => update({ showDpad: e.target.checked })} />
        </label>

        <label className="setting">
          <span>
            <strong>Show controls help</strong>
            <span className="muted small">Display the controls hint beneath each game.</span>
          </span>
          <input
            type="checkbox"
            checked={prefs.showControlsHelp}
            onChange={(e) => update({ showControlsHelp: e.target.checked })}
          />
        </label>
      </form>

      {!cleared && <BestScores />}

      <section className="danger-zone" aria-labelledby="data-h">
        <h2 id="data-h">Your data</h2>
        <p className="muted">
          Best scores, recently played games and these settings are stored only on this device. Clearing your browser
          data will also remove them.
        </p>
        {cleared ? (
          <p role="status">Local data cleared.</p>
        ) : confirming ? (
          <div className="row">
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                clearAll();
                update(DEFAULT_PREFERENCES);
                setConfirming(false);
                setCleared(true);
              }}
            >
              Yes, delete scores &amp; settings
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>
            Clear local data…
          </button>
        )}
      </section>

      <p>
        <a href={href.home()}>← {t.backToHome}</a>
      </p>
    </main>
  );
}
