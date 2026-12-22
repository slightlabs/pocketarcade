import { readdirSync, readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

/** Each game's registry entry, read from `src/games/<id>/meta.tsx` so a new game is tested automatically. */
const GAMES_DIR = new URL('../../src/games/', import.meta.url);
const METAS: { id: string; src: string }[] = readdirSync(GAMES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && readdirSync(new URL(`${d.name}/`, GAMES_DIR)).includes('meta.tsx'))
  .map((d) => {
    const src = readFileSync(new URL(`${d.name}/meta.tsx`, GAMES_DIR), 'utf8');
    return { id: /^ {2}id: '([a-z0-9-]+)',$/m.exec(src)?.[1] ?? '', src };
  });

// Fail loudly rather than silently testing nothing if the layout changes again.
if (METAS.length < 20 || METAS.some((m) => !m.id)) {
  throw new Error(`Expected a meta.tsx with an id in every game folder; found ${METAS.length}.`);
}

/** Every game id in the registry. */
export const GAME_IDS: string[] = METAS.map((m) => m.id);

/** Daily-puzzle games (entries with `daily: true`). */
export const DAILY_IDS: string[] = METAS.filter((m) => /^ {2}daily: true,$/m.test(m.src)).map((m) => m.id);

/** Collect page errors and console errors; call the returned check at the end of a test. */
export function watchErrors(page: Page): () => void {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    // Ignore noise from the browser itself (e.g. a missing favicon request in a test server), and from
    // scripts the host adds to the live site (Cloudflare's analytics beacon), which are not part of the games.
    if (m.type() === 'error' && !/favicon|Failed to load resource|cloudflareinsights\.com/.test(m.text()))
      errors.push(`console: ${m.text()}`);
  });
  return () => expect(errors, errors.join('\n')).toEqual([]);
}

/** True if the canvas shows more than a flat colour (the game drew something). */
export async function canvasHasDrawing(page: Page): Promise<boolean> {
  return page.locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const g = c.getContext('2d');
    if (!g || !c.width || !c.height) return false;
    const { data } = g.getImageData(0, 0, c.width, c.height);
    const colours = new Set<number>();
    for (let i = 0; i < data.length; i += 4 * 97) colours.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    return colours.size > 3;
  });
}
