/**
 * User-facing interface strings and the active language.
 *
 * Components read `t.someKey` while rendering; `t` is a live binding that
 * setLocale() swaps, and the preferences provider re-renders the app when the
 * language changes. Add a language by creating `i18n/<code>.ts` (typed as
 * `Strings`) and listing it in LOCALES.
 */
import { en, type Strings } from './i18n/en';
import { es } from './i18n/es';

export type { Strings };

export const LOCALES = { en, es } satisfies Record<string, Strings>;
export type Locale = keyof typeof LOCALES;

/** Each language's own name for itself, for the picker. */
export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', es: 'Español' };

const isLocale = (code: string): code is Locale => Object.hasOwn(LOCALES, code);

/** The language to use: an explicit choice, else the first supported device language, else English. */
export function pickLocale(choice: string, languages: readonly string[]): Locale {
  if (isLocale(choice)) return choice;
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0]!;
    if (isLocale(base)) return base;
  }
  return 'en';
}

export let locale: Locale = 'en';
export let t: Strings = en;

export function setLocale(next: Locale): void {
  locale = next;
  t = LOCALES[next];
  if (typeof document !== 'undefined') document.documentElement.lang = next;
}
