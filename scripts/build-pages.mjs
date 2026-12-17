// Writes the static pages (one per game, group and language), sitemap.xml and
// robots.txt into dist/. Runs after `vite build` as part of `npm run build`.
// The pages come from src/pages/render.tsx, using the game registry itself.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createServer } from 'vite';

const base = process.env.BASE_PATH ?? '/';
const site = process.env.VITE_SITE_URL ?? 'https://pocketarcade.link/';

const server = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { renderSite } = await server.ssrLoadModule('/src/pages/render.tsx');
  const { games } = await server.ssrLoadModule('/src/registry/index.tsx');
  const missing = games.flatMap((g) => [`shots/${g.id}.jpg`, `og/${g.id}.jpg`]).filter((f) => !existsSync(join('dist', f)));
  if (missing.length) {
    throw new Error(`Missing page images: ${missing.join(', ')}\nRun "npm run media -- --pages", then build again.`);
  }
  const files = renderSite({ site, base });
  for (const [path, content] of Object.entries(files)) {
    const out = join('dist', path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, content);
  }
  console.log(`Wrote ${Object.keys(files).length - 2} pages, sitemap.xml and robots.txt for ${site}`);
} finally {
  await server.close();
}
