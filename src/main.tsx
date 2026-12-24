import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { PreferencesProvider } from './app/preferences';
import { loadLocale, pickLocale } from './app/strings';
import { getPreferences } from './storage/preferences';
import { migrateRenamedGames } from './storage/renames';
import './styles.css';

migrateRenamedGames();

const render = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <PreferencesProvider>
        <App />
      </PreferencesProvider>
    </StrictMode>,
  );

// Load a non-English language before the first paint so the page doesn't flash English.
const first = pickLocale(getPreferences().language, navigator.languages ?? [navigator.language]);
loadLocale(first).then(render, render);
