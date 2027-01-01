import { useEffect } from 'react';
import { games, localized } from '../registry';
import { APP_VERSION, links, sponsorLinks } from './config';
import { href } from './router';
import { locale, t } from './strings';

export function About({ section }: { section?: string }) {
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [section]);

  return (
    <main id="main" className="page prose">
      <h1>About {t.appName}</h1>
      <p>
        {t.appName} is a free, open-source arcade of quick, classic-style games. It runs in your browser, needs no
        account, saves scores on your device, and works offline once it has loaded.
      </p>

      <h2 id="help">Controls &amp; help</h2>
      <ul>
        {games.map((entry) => localized(entry, locale)).map((g) => (
          <li key={g.id}>
            <strong>{g.title}</strong> — {t.touch}: {g.controls.touch}. {t.keyboard}: {g.controls.keyboard}.
          </li>
        ))}
      </ul>
      <h3>Keyboard shortcuts (all games)</h3>
      <ul>
        <li>
          <kbd>Space</kbd> start · <kbd>P</kbd> or <kbd>Esc</kbd> pause · <kbd>P</kbd> resume
        </li>
        <li>
          <kbd>R</kbd> restart (when paused or after game over) · <kbd>M</kbd> sound on/off · <kbd>F</kbd> full
          screen
        </li>
      </ul>
      <h3>On phones and tablets</h3>
      <ul>
        <li>Swipe, drag or tap anywhere around the game — your thumb doesn’t need to cover the board.</li>
        <li>Turn your phone sideways for a bigger board in Snake, 2048 and Prism.</li>
        <li>The screen stays awake while you play. Games pause when you switch apps and resume only when you choose.</li>
        <li>The arrow pad and vibration can be turned off in Settings.</li>
      </ul>

      <h2 id="install">Install on your device</h2>
      <ul>
        <li>
          <strong>Android (Chrome, Edge, Samsung Internet):</strong> tap <em>Install</em> in the header, or open the
          browser menu and choose <em>Install app</em> / <em>Add to Home screen</em>.
        </li>
        <li>
          <strong>iPhone &amp; iPad (Safari):</strong> tap the <em>Share</em> button, then <em>Add to Home Screen</em>.
        </li>
        <li>
          <strong>Desktop (Chrome, Edge):</strong> click <em>Install</em> in the header or the install icon in the
          address bar.
        </li>
        <li>
          <strong>Firefox:</strong> desktop Firefox does not install web apps; you can still play in a tab and
          bookmark it.
        </li>
      </ul>

      <h2 id="offline">Offline play</h2>
      <p>
        After your first visit, the app and all games are cached on your device, so they launch without a connection.
        When a new version is published you will see a <em>Reload</em> prompt — nothing changes mid-game.
      </p>

      <h2 id="privacy">Privacy</h2>
      <p>
        No accounts, no ads and no cookies, and no network calls are needed to play. Scores and settings live only in
        your browser’s local storage; clearing site data removes them. You can back them up to a file, or clear them, in{' '}
        <a href={href.settings()}>Settings</a>.
      </p>
      <p>
        To see how many people visit, the website uses{' '}
        <a href="https://www.cloudflare.com/web-analytics/" rel="noopener">Cloudflare Web Analytics</a>. It counts page
        views, with the country, browser, type of device, loading time and the site that linked here. It uses no cookies
        and builds no profile of you, and it never sees your scores. The games work the same if you block it.
      </p>
      <p>
        If you choose to <a href={href.feedback()}>send feedback</a>, the link opens a form with the game, app version
        and browser filled in. You see it all first, and nothing is submitted until you send it.
      </p>

      <h2 id="accessibility">Accessibility</h2>
      <ul>
        <li>Every game can be played with either a keyboard or touch.</li>
        <li>All controls are labelled buttons with visible focus outlines.</li>
        <li>Game status (score, lives, paused) is shown as text, not only colour.</li>
        <li>Interface animation follows your system’s reduced-motion setting, or set it in Settings.</li>
        <li>Text scales with your browser’s font size.</li>
      </ul>
      <p>
        Found a barrier? Please <a href={href.feedback()}>tell us</a> so we can fix it.
      </p>

      <h2 id="open-source">Open source</h2>
      <p>
        Version {APP_VERSION}. Released under the MIT License. All artwork and sounds are original and generated in
        code. <a href={href.licences()}>{t.licences.title}</a> lists the open-source code and word lists we use.
      </p>
      {links && (
        <ul>
          <li>
            <a href={links.source}>Source code</a>
          </li>
          <li>
            <a href={links.docs}>Documentation &amp; adding a game</a>
          </li>
          <li>
            <a href={links.releases}>Release notes</a>
          </li>
        </ul>
      )}

      <h2 id="support">Support the project</h2>
      <p>
        {t.appName} will stay free, with no ads and no cookies. If you enjoy it and want to help keep new games
        coming, you can chip in — entirely optional, and nothing in the app changes either way.
      </p>
      <ul>
        <li>
          <a href={sponsorLinks.github} rel="noopener">Sponsor on GitHub</a>
        </li>
        <li>
          <a href={sponsorLinks.coffee} rel="noopener">Buy me a coffee</a>
        </li>
      </ul>
      <p>
        <a href={href.home()}>← {t.backToHome}</a>
      </p>
    </main>
  );
}
