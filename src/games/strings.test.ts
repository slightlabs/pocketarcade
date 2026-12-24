import { describe, expect, it } from 'vitest';
import { LOCALE_CODES } from '../app/strings';

/**
 * Types catch a missing key, but not a list that is too short or a missing
 * entry in a Record<string, …>. Compare every language with English.
 */
const files = import.meta.glob<Record<string, unknown>>('./*/strings.ts', { eager: true, import: 'STRINGS' });

/** Word lists may differ between languages; null means "use the built-in English ones". */
const OWN_WORDS = new Set(['themes', 'fill', 'answers', 'allowed']);

function differences(a: unknown, b: unknown, path: string): string[] {
  // Lumen Ward's rules give English reasons, which other languages look up.
  if (OWN_WORDS.has(path.split('.').at(-1)!) || path === 'lumen-ward.problems') return [];
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return [`${path}: ${typeof a} / ${typeof b}`];
  if (typeof a === 'string') return !!a.trim() === !!(b as string).trim() ? [] : [`${path}: empty`];
  if (!a || typeof a !== 'object') return [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b as object)]);
  return [...keys].flatMap((k) => differences((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`));
}

describe('text inside the games', () => {
  it.each(LOCALE_CODES.filter((c) => c !== 'en'))('has the same shape in %s as in English', (code) => {
    const wrong = Object.entries(files).flatMap(([file, table]) => differences(table.en, table[code], file.split('/')[1]!));
    expect(wrong).toEqual([]);
  });
});
