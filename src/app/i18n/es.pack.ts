import type { MetaText } from '../../registry/kit';
import { es } from './es';

/**
 * Everything Spanish in one lazily loaded chunk: the interface strings and each
 * game's `meta.es.ts`. English users never download it.
 */
const files = import.meta.glob<MetaText>('../../games/*/meta.es.ts', { eager: true, import: 'default' });

export const strings = es;
export const games: Record<string, MetaText> = Object.fromEntries(
  Object.entries(files).map(([path, text]) => [path.split('/').at(-2)!, text]),
);
