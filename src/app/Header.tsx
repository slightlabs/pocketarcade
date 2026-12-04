import { href } from './router';
import { t } from './strings';
import { useInstallPrompt } from '../pwa/useInstallPrompt';

export function Header() {
  const install = useInstallPrompt();
  return (
    <header className="site-header">
      <a className="brand" href={href.home()} aria-label={`${t.appName} home`}>
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="28" height="28" />
        <span>{t.appName}</span>
      </a>
      <nav className="header-actions" aria-label={t.nav.app}>
        {install.canPrompt && (
          <button type="button" className="btn btn-accent" onClick={() => void install.promptInstall()}>
            {t.install}
          </button>
        )}
        {install.needsManualGuide && (
          <a className="btn btn-accent" href={href.about('install')}>
            {t.install}
          </a>
        )}
        <a className="btn btn-ghost icon-btn" href={href.settings()} aria-label={t.settings} title={t.settings}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              fill="currentColor"
              d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"
              transform="translate(-1 0)"
            />
          </svg>
        </a>
      </nav>
    </header>
  );
}
