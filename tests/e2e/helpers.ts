import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

/** Every game id in the registry, read from the source so a new game is tested automatically. */
export const GAME_IDS: string[] = [
  ...readFileSync(new URL('../../src/registry/index.tsx', import.meta.url), 'utf8').matchAll(/^ {4}id: '([a-z0-9-]+)',$/gm),
].map((m) => m[1]!);

/** Daily-puzzle games (registry entries with `daily: true`). */
export const DAILY_IDS: string[] = (() => {
  const src = readFileSync(new URL('../../src/registry/index.tsx', import.meta.url), 'utf8');
  return GAME_IDS.filter((id) => new RegExp(`id: '${id}',\\n(?: {4}\\w+: [^\\n]+\\n)*? {4}daily: true`).test(src));
})();

/** Collect page errors and console errors; call the returned check at the end of a test. */
export function watchErrors(page: Page): () => void {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    // Ignore noise from the browser itself (e.g. a missing favicon request in a test server).
    if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`);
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
