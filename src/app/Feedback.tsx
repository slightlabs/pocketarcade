import { useState } from 'react';
import { useOnline } from '../pwa/useOnline';
import { games, getGame } from '../registry';
import { APP_VERSION, FEEDBACK_EMAIL, FEEDBACK_REPO } from './config';
import { describeDevice, FEEDBACK_KINDS, issueUrl, mailUrl } from './feedbackLinks';
import { href } from './router';
import { locale, t } from './strings';

const byTitle = [...games].sort((a, b) => a.title.localeCompare(b.title));

export function Feedback({ gameId }: { gameId?: string }) {
  const online = useOnline();
  const [chosen, setChosen] = useState(() => (gameId && getGame(gameId)?.id) || '');
  const ctx = {
    game: chosen ? (getGame(chosen)?.title ?? '') : '',
    version: APP_VERSION,
    device: describeDevice({
      userAgent: navigator.userAgent,
      touchPoints: navigator.maxTouchPoints,
      width: window.innerWidth,
      height: window.innerHeight,
      installed: window.matchMedia('(display-mode: standalone)').matches,
      language: locale,
    }),
  };

  return (
    <main id="main" className="page">
      <h1>{t.feedback.title}</h1>
      <p>{t.feedback.intro}</p>
      {!online && <p role="status">{t.feedback.offline}</p>}

      <label className="setting">
        <span>
          <strong>{t.feedback.which}</strong>
        </span>
        <select value={chosen} onChange={(e) => setChosen(e.target.value)}>
          <option value="">{t.feedback.noGame}</option>
          {byTitle.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </label>

      {FEEDBACK_KINDS.map((kind) => {
        const { heading, text } = t.feedback[kind];
        return (
          <section key={kind} className="feedback-kind" aria-labelledby={`feedback-${kind}`}>
            <h2 id={`feedback-${kind}`}>{heading}</h2>
            <p className="muted">{text}</p>
            <div className="row">
              <a
                className="btn btn-accent"
                href={issueUrl(FEEDBACK_REPO, kind, ctx)}
                target="_blank"
                rel="noopener"
                aria-describedby={`feedback-${kind}`}
              >
                {t.feedback.github}
              </a>
              {FEEDBACK_EMAIL && (
                <a
                  className="btn btn-ghost"
                  href={mailUrl(FEEDBACK_EMAIL, kind, ctx, heading, text)}
                  aria-describedby={`feedback-${kind}`}
                >
                  {t.feedback.email}
                </a>
              )}
            </div>
          </section>
        );
      })}

      <h2>{t.feedback.privacyHeading}</h2>
      <p>{t.feedback.privacy}</p>
      <p className="muted small">{t.feedback.filledIn(ctx.version, ctx.device)}</p>
      <p>
        <a href={href.home()}>{t.backToHome}</a>
      </p>
    </main>
  );
}
