import type { ReactNode } from 'react';

/** Every game's preview drawing by game id, in one chunk that loads after the first page (see app/Preview.tsx). */
const files = import.meta.glob<ReactNode>('../games/*/preview.tsx', { eager: true, import: 'default' });

export const previews: Record<string, ReactNode> = Object.fromEntries(
  Object.entries(files).map(([path, drawing]) => [path.split('/').at(-2)!, drawing]),
);
