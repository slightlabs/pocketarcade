import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getPreferences, savePreferences, type Preferences } from '../storage/preferences';
import { isLoaded, loadLocale, locale, pickLocale, setLocale } from './strings';

interface PreferencesValue {
  prefs: Preferences;
  update(patch: Partial<Preferences>): void;
  reducedMotion: boolean;
}

const Ctx = createContext<PreferencesValue | null>(null);

function useSystemReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const on = () => setReduced(mql.matches);
    mql.addEventListener('change', on);
    return () => mql.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(getPreferences);
  const system = useSystemReducedMotion();
  const reducedMotion = prefs.motion === 'system' ? system : prefs.motion === 'reduced';
  const [deviceLanguages, setDeviceLanguages] = useState(() => navigator.languages ?? [navigator.language]);
  useEffect(() => {
    const on = () => setDeviceLanguages(navigator.languages ?? [navigator.language]);
    window.addEventListener('languagechange', on);
    return () => window.removeEventListener('languagechange', on);
  }, []);
  // Languages other than English load on demand; keep showing the current one until it arrives.
  const wanted = pickLocale(prefs.language, deviceLanguages);
  const [, setArrived] = useState(0);
  useEffect(() => {
    if (isLoaded(wanted)) return;
    let live = true;
    loadLocale(wanted).then(
      () => live && setArrived((n) => n + 1),
      () => {}, // offline and never cached: stay in the current language
    );
    return () => {
      live = false;
    };
  }, [wanted]);
  const lang = isLoaded(wanted) ? wanted : locale;
  // Switch before children render, so they read the new strings.
  useMemo(() => setLocale(lang), [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  const value = useMemo<PreferencesValue>(
    () => ({
      prefs,
      reducedMotion,
      update(patch) {
        setPrefs((p) => {
          const next = { ...p, ...patch };
          savePreferences(next);
          return next;
        });
      },
    }),
    [prefs, reducedMotion],
  );
  // Keyed by language: a change re-renders every component with the new strings.
  return (
    <Ctx.Provider value={value}>
      <Fragment key={lang}>{children}</Fragment>
    </Ctx.Provider>
  );
}

export function usePreferences(): PreferencesValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePreferences must be used inside PreferencesProvider');
  return v;
}
