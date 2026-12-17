# Getting started

## Players

Open **https://pocketarcade.link/** and pick a game. That's it.

To install:

- **Android / Chrome / Edge:** tap **Install** in the header (or browser menu → *Install app*).
- **iPhone / iPad:** in Safari tap **Share → Add to Home Screen**.
- **Desktop Chrome / Edge:** click **Install** in the header or the install icon in the address bar.

Once the page has loaded once, every game works offline.

## Developers

Requirements: Node.js 22 or newer, npm.

```bash
git clone https://github.com/slightlabs/pocketarcade.git
cd pocketarcade
npm install
npm run dev
```

Open the printed URL. The dev server does **not** register the service worker (to avoid stale caches while you
work). To test install and offline behaviour, use a production build:

```bash
npm run build
npm run preview
```

Then in Chrome DevTools → *Application* you can inspect the manifest and service worker, and toggle *Offline* in the
*Network* tab.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm test` | Vitest unit tests |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript project check |
| `npm run build` | Type-check and build to `dist/` (includes `sw.js`, the static pages and the sitemap) |
| `npm run preview` | Serve `dist/` locally |
| `npm run size` | Check the built bundle against its size budget (after `npm run build`) |
| `npm run e2e` | Browser tests on phone and desktop: every game, daily puzzles, offline, accessibility (after `npm run build`; first run `npx playwright install chromium`) |
| `npm run icons` | Regenerate PNG/SVG icons from `scripts/generate-icons.mjs` |
| `npm run media` | Regenerate the link-preview image, README GIF and screenshots (see below) |

### Environment variables (build time)

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_PATH` | `/` | Public base path. CI sets `/<repo>/` for GitHub Pages. |
| `VITE_REPO_URL` | *(empty)* | Repository URL used for footer links. CI sets it automatically. |
| `VITE_SITE_URL` | official site | Absolute site URL used in link-preview tags. CI sets it for your fork. |

### Marketing media

`npm run media` starts a Vite dev server, drives the real app in headless Chrome and writes:

- `public/shots/<id>.jpg` and `public/og/<id>.jpg` — each game's screenshot and 1200×630 link preview, for its static page.
  `npm run media -- --pages` writes only these (add game ids for just those games); the build needs them for every game
- `public/og-image.png` — the 1200×630 link-preview image referenced by `index.html`
- `docs/media/social-preview.png` — 1280×640 image for **GitHub → Settings → Social preview** (upload manually)
- `docs/media/games.png` and `docs/media/demo.gif` — README media

It needs Google Chrome (set `CHROME_PATH` if it isn't at `/usr/bin/google-chrome`). Re-run it after visual changes.
Don't edit the source while it runs: hot reload interrupts the games being captured.
Gameplay is steered with the games' own logic plus dev-only state hooks that Vite strips from production.

### Testing on a phone

Run `npm run dev -- --host` and open the LAN URL on your phone (same Wi-Fi). Service workers and install require HTTPS,
so test those on the deployed site or via a tunnel.
