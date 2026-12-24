import { lazy, Suspense, useEffect } from 'react';
import { About } from './About';
import { Banners } from './Banners';
import { Feedback } from './Feedback';
import { Footer } from './Footer';
import { watchPads } from './gamepad';
import { GamePage } from './GamePage';
import { Header } from './Header';
import { Home } from './Home';
import { Settings } from './Settings';
import { DailyCalendar } from './DailyCalendar';
import { useRoute } from './router';
import { getGame, localized } from '../registry';
import { locale, t } from './strings';

const Licences = lazy(() => import('./licences/Licences'));

const playingTitle = (id: string) => {
  const g = getGame(id);
  return g && localized(g, locale).title;
};

export function App() {
  const route = useRoute();
  const playing = route.name === 'play';

  useEffect(watchPads, []);

  useEffect(() => {
    const title =
      route.name === 'play'
        ? playingTitle(route.gameId)
        : route.name === 'calendar'
          ? t.calendarTitle
          : route.name === 'settings'
          ? t.settings
          : route.name === 'feedback'
            ? t.feedback.title
          : route.name === 'about'
            ? t.about
          : route.name === 'licences'
            ? t.licences.title
            : null;
    document.title = title ? `${title} · ${t.appName}` : `${t.appName} — ${t.tagline}`;
    document.documentElement.classList.toggle('playing', playing);
    if (route.name !== 'about') window.scrollTo(0, 0);
  }, [route, playing]);

  return (
    <div className={`app${playing ? ' app-playing' : ''}`}>
      {/* A plain #main link would be read as a route by the hash router. */}
      <button
        type="button"
        className="skip-link"
        onClick={() => {
          const main = document.getElementById('main');
          main?.setAttribute('tabindex', '-1');
          main?.focus();
        }}
      >
        Skip to content
      </button>
      {/* The game screen is immersive: its HUD has Home, sound and fullscreen. */}
      {!playing && <Header />}
      {!playing && <Banners />}
      {route.name === 'home' && <Home />}
      {route.name === 'play' && (
        <GamePage
          key={`${route.gameId}${route.shared ? `:shared:${route.shared}` : ''}${route.challenge ? `:challenge:${route.challenge}` : ''}${route.daily ? `:daily:${route.day ?? ''}` : ''}`}
          gameId={route.gameId}
          daily={!!route.daily}
          day={route.day}
          shared={route.shared}
          challenge={route.challenge}
        />
      )}
      {route.name === 'calendar' && <DailyCalendar />}
      {route.name === 'settings' && <Settings />}
      {route.name === 'feedback' && <Feedback key={route.gameId ?? ''} gameId={route.gameId} />}
      {route.name === 'about' && <About section={route.section} />}
      {route.name === 'licences' && (
        <Suspense fallback={<main id="main" className="page" />}>
          <Licences />
        </Suspense>
      )}
      {!playing && <Footer />}
    </div>
  );
}
