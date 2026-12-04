/**
 * Text drawn inside games, per language. A game keeps its strings in its own
 * `strings.ts`: an English object, other languages typed to match it (so
 * TypeScript flags a missing key), and a table of them:
 *
 *   const en = { level: (n: number) => `Level ${n}`, next: 'Next' };
 *   const es: typeof en = { level: (n) => `Nivel ${n}`, next: 'Siguiente' };
 *   export const STRINGS = { en, es };
 *
 * Then `pickStrings(STRINGS, ctx.locale())` in the factory and in reset().
 */
export function pickStrings<T>(table: { en: T } & Partial<Record<string, T>>, locale: string): T {
  return table[locale] ?? table.en;
}
