import type { MetaText } from '../../registry/kit';
import { zh } from './zh';

/**
 * Everything Chinese in one lazily loaded chunk: the interface strings and each
 * game's `meta.zh.ts`. English users never download it.
 */
const files = import.meta.glob<MetaText>('../../games/*/meta.zh.ts', { eager: true, import: 'default' });

export const strings = zh;
export const games: Record<string, MetaText> = Object.fromEntries(
  Object.entries(files).map(([path, text]) => [path.split('/').at(-2)!, text]),
);
