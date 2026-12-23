import { useState } from 'react';
import { clearAll } from '../storage/safeStorage';
import { DEFAULT_PREFERENCES, GAME_SPEEDS, type Preferences } from '../storage/preferences';
import { clearProgress } from '../storage/progress';
import { clearBest, getAllScores } from '../storage/scores';
import { games, localized, runKey, type GameMeta } from '../registry';
import { canVibrate } from '../games/shared/sound';
import { BackupPanel } from './BackupPanel';
import { StorageNotice } from './StorageNotice';
import { usePreferences } from './preferences';
import { href } from './router';
import { isLocale, LANGUAGE_NAMES, locale, LOCALE_CODES, t } from './strings';

/** Games with a best score, and a short summary such as "Normal 300 · Hard 120". */
function bestScores(): { game: GameMeta; summary: string }[] {
  const scores = getAllScores();
  return games.map((g) => localized(g, locale)).flatMap((game) => {
    const choices = game.variants?.choices ?? [{ id: '', label: '' }];
    const parts = choices.flatMap((c) => {
      const name = c.label && (t.difficulty[c.id] ?? c.label);
      return GAME_SPEEDS.flatMap((speed) => {
        const v = scores[runKey(game, c.id, speed)];
        const label = [name, speed < 1 && t.speed(speed * 100)].filter(Boolean).join(' ');
        return v ? [label ? `${label}: ${v.toLocaleString()}` : v.toLocaleString()] : [];
      });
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
      <h2 id="best-h">{t.set.bestHeading}</h2>
      <p role="status" className={forgot ? '' : 'sr-only'}>
        {forgot && t.set.forgot(forgot)}
      </p>
      {list.length === 0 ? (
        <p className="muted">{t.set.bestNone}</p>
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
                      clearProgress(game.id);
                      setConfirming(null);
                      setForgot(game.title);
                      setVersion((v) => v + 1);
                    }}
                  >
                    {t.set.forgetYes}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    ref={(el) => el?.focus()}
                    onClick={() => setConfirming(null)}
                  >
                    {t.set.cancel}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-label={t.set.forgetLabel(game.title)}
                  onClick={() => {
                    setConfirming(game.id);
                    setForgot('');
                  }}
                >
                  {t.set.forget}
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
  const [restored, setRestored] = useState(0);

  return (
    <main id="main" className="page">
      <h1>{t.settings}</h1>

      <StorageNotice />

      <form className="settings" onSubmit={(e) => e.preventDefault()}>
        <label className="setting">
          <span>
            <strong>{t.set.language}</strong>
            <span className="muted small">{t.set.languageHint}</span>
          </span>
          <select value={isLocale(prefs.language) ? prefs.language : 'auto'} onChange={(e) => update({ language: e.target.value })}>
            <option value="auto">{t.set.languageAuto}</option>
            {LOCALE_CODES.map((code) => (
              <option key={code} value={code} lang={code}>
                {LANGUAGE_NAMES[code]}
              </option>
            ))}
          </select>
        </label>

        <label className="setting">
          <span>
            <strong>{t.set.sound}</strong>
            <span className="muted small">{t.set.soundHint}</span>
          </span>
          <input type="checkbox" checked={prefs.sound} onChange={(e) => update({ sound: e.target.checked })} />
        </label>

        <label className="setting">
          <span>
            <strong>{t.set.motion}</strong>
            <span className="muted small">{t.set.motionHint}</span>
          </span>
          <select
            value={prefs.motion}
            onChange={(e) => update({ motion: e.target.value as typeof prefs.motion })}
          >
            <option value="system">{t.set.motionSystem}</option>
            <option value="reduced">{t.set.motionReduced}</option>
            <option value="full">{t.set.motionFull}</option>
          </select>
        </label>

        <label className="setting">
          <span>
            <strong>{t.set.speed}</strong>
            <span className="muted small">{t.set.speedHint}</span>
          </span>
          <select value={prefs.speed} onChange={(e) => update({ speed: Number(e.target.value) as Preferences['speed'] })}>
            {GAME_SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s === 1 ? t.set.speedFull : `${s * 100}%`}
              </option>
            ))}
          </select>
        </label>

        {canVibrate() && (
          <label className="setting">
            <span>
              <strong>{t.set.vibration}</strong>
              <span className="muted small">{t.set.vibrationHint}</span>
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
            <strong>{t.set.dpad}</strong>
            <span className="muted small">{t.set.dpadHint}</span>
          </span>
          <input type="checkbox" checked={prefs.showDpad} onChange={(e) => update({ showDpad: e.target.checked })} />
        </label>

        <label className="setting">
          <span>
            <strong>{t.set.controlsHelp}</strong>
            <span className="muted small">{t.set.controlsHelpHint}</span>
          </span>
          <input
            type="checkbox"
            checked={prefs.showControlsHelp}
            onChange={(e) => update({ showControlsHelp: e.target.checked })}
          />
        </label>
      </form>

      {!cleared && <BestScores key={restored} />}

      <BackupPanel
        onRestored={() => {
          setRestored((n) => n + 1);
          setCleared(false);
        }}
      />

      <section className="danger-zone" aria-labelledby="data-h">
        <h2 id="data-h">{t.set.dataHeading}</h2>
        <p className="muted">{t.set.dataNote}</p>
        {cleared ? (
          <p role="status">{t.set.cleared}</p>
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
              {t.set.clearYes}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
              {t.set.cancel}
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>
            {t.set.clear}
          </button>
        )}
      </section>

      <p>
        <a href={href.home()}>← {t.backToHome}</a>
      </p>
    </main>
  );
}
