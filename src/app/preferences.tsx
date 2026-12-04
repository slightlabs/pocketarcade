import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getPreferences, savePreferences, type Preferences } from '../storage/preferences';
import { pickLocale, setLocale } from './strings';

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
  // Switch before children render, so they read the new strings.
  const lang = pickLocale(prefs.language, deviceLanguages);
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
