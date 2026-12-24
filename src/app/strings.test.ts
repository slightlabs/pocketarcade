import { afterEach, describe, expect, it } from 'vitest';
import { en } from './i18n/en';
import { LOCALE_CODES, loadLocale, pickLocale, setLocale, t } from './strings';

/** Every leaf key of a dictionary, e.g. "set.forget". */
const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe('strings', () => {
  afterEach(() => setLocale('en'));

  it('picks an explicit choice, else the first supported device language, else English', () => {
    expect(pickLocale('es', ['en-GB'])).toBe('es');
    expect(pickLocale('auto', ['fr-FR', 'es-MX', 'en'])).toBe('es');
    expect(pickLocale('auto', ['en-US', 'es'])).toBe('en');
    expect(pickLocale('auto', ['fr', 'de'])).toBe('en');
    expect(pickLocale('auto', ['zh-Hans-CN', 'en'])).toBe('zh');
    expect(pickLocale('xx', [])).toBe('en');
  });

  it('every language has the same keys as English, with no empty text', async () => {
    for (const code of LOCALE_CODES) {
      await loadLocale(code);
      setLocale(code);
      const dict = t;
      expect(keys(dict).sort(), code).toEqual(keys(en).sort());
      for (const k of keys(dict)) {
        const v = k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], dict);
        const text = typeof v === 'function' ? (v as (...a: unknown[]) => string)(2, 'X', 'Y') : v;
        expect(typeof text === 'string' && text.trim().length > 0, `${code}: ${k}`).toBe(true);
      }
    }
  });

  it('switches the live strings', async () => {
    await loadLocale('es');
    setLocale('es');
    expect(t.settings).toBe('Ajustes');
    await loadLocale('zh');
    setLocale('zh');
    expect(t.settings).toBe('设置');
    setLocale('en');
    expect(t.settings).toBe('Settings');
  });
});
