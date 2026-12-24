/**
 * User-facing interface strings and the active language.
 *
 * Components read `t.someKey` while rendering; `t` is a live binding that
 * setLocale() swaps, and the preferences provider re-renders the app when the
 * language changes. English is built in; other languages load on demand as one
 * chunk (`i18n/<code>.pack.ts`: interface strings plus every game's
 * `meta.<code>.ts`), so call loadLocale() before setLocale(). Add a language by
 * creating `i18n/<code>.ts` (typed as `Strings`), its pack, and listing it in
 * PACKS and LANGUAGE_NAMES.
 */
import { addMetaText } from '../registry';
import type { MetaText } from '../registry/kit';
import { en, type Strings } from './i18n/en';

export type { Strings };

interface Pack {
  strings: Strings;
  games: Record<string, MetaText>;
}

const PACKS = {
  en: async (): Promise<Pack> => ({ strings: en, games: {} }),
  es: (): Promise<Pack> => import('./i18n/es.pack'),
  zh: (): Promise<Pack> => import('./i18n/zh.pack'),
} satisfies Record<string, () => Promise<Pack>>;
export type Locale = keyof typeof PACKS;

/** Supported languages, in picker order. */
export const LOCALE_CODES = Object.keys(PACKS) as Locale[];

/** Each language's own name for itself, for the picker. */
export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', es: 'Español', zh: '简体中文' };

export const isLocale = (code: string): code is Locale => Object.hasOwn(PACKS, code);

/** The language to use: an explicit choice, else the first supported device language, else English. */
export function pickLocale(choice: string, languages: readonly string[]): Locale {
  if (isLocale(choice)) return choice;
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0]!;
    if (isLocale(base)) return base;
  }
  return 'en';
}

const loaded: Partial<Record<Locale, Strings>> = { en };

export const isLoaded = (code: Locale): boolean => code in loaded;

/** Fetch a language's strings (once). Rejects if the chunk can't load, e.g. offline before it was cached. */
export async function loadLocale(code: Locale): Promise<void> {
  if (loaded[code]) return;
  const pack = await PACKS[code]();
  addMetaText(code, pack.games);
  loaded[code] = pack.strings;
}

export let locale: Locale = 'en';
export let t: Strings = en;

/** Switch to a language that has been loaded (falls back to English if it hasn't). */
export function setLocale(next: Locale): void {
  const strings = loaded[next];
  locale = strings ? next : 'en';
  t = strings ?? en;
  if (typeof document !== 'undefined') document.documentElement.lang = locale === 'zh' ? 'zh-Hans' : locale;
}
