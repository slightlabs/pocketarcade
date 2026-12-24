# Contributing to PocketArcade

Thanks for helping! PocketArcade values **a few polished games over many rushed ones**, so please read this before
starting larger work.

## Ways to help

- **From the app** — the *Feedback* page (footer, or the link on any game's pause screen) opens the right template
  with the game, version and device filled in.
- **Report a bug** — use the *Bug report* issue template. Include device, browser and steps to reproduce.
- **Request a game** — use the *Game request* template. Explain how it plays with both touch and keyboard.
- **Improve a game** — use the *Improve a game* template to suggest a change to an existing game.
- **Improve accessibility, performance or docs** — always welcome.
- **Add a game** — open a game request first so we can agree on scope, then follow
  [docs/adding-a-game.md](docs/adding-a-game.md).

## Development workflow

1. Fork and clone, then `npm install`.
2. Create a branch: `git checkout -b feat/my-change`.
3. Run `npm run dev` and make your change.
4. Before pushing, run `npm run lint && npm run typecheck && npm test && npm run build && npm run size && npm run e2e`. CI runs the same checks plus Lighthouse on every pull request, and nothing deploys unless they pass.
5. Open a pull request describing what changed and how you tested it (include the devices/browsers you tried).

CI runs the same checks on every pull request.

## Guidelines

- TypeScript strict mode; no `any` without a good reason.
- Keep game rules in a pure `logic.ts` with unit tests; keep rendering and input in `index.ts`.
- Every game must be playable with touch **and** keyboard, pause cleanly, and release all listeners/loops in
  `dispose()`.
- User-facing UI strings go in `src/app/i18n/en.ts` (read them as `t.key` from `src/app/strings.ts`), never
  hard-coded in components. Add the same key to every other language in `src/app/i18n/`; TypeScript and a unit
  test fail if one is missing.

### Adding a language

1. Copy `src/app/i18n/es.ts` to `src/app/i18n/<code>.ts` (an ISO 639-1 code such as `fr`), translate every
   value, and keep the `Strings` type annotation.
2. Copy `src/app/i18n/es.pack.ts` to `<code>.pack.ts`, pointing it at your strings and at `meta.<code>.ts` files.
   Each language loads on demand as this one chunk, so it never adds to the app shell.
3. Add it to `PACKS` and `LANGUAGE_NAMES` (the language's own name for itself) in `src/app/strings.ts`.
4. Run `npm run typecheck && npm test`, then check the home page, a game's start screen and Settings at phone
   width: longer words must not overflow.

The device language is picked automatically; players can override it in Settings.

### Translating a game

Every game is in English, Spanish and Simplified Chinese. A game without a translation for some language simply stays in English, so
new languages can arrive one game at a time.

1. Text drawn on the canvas goes in the game's `strings.ts`: add your language next to `en`, typed `typeof en` so
   TypeScript flags anything missing. Sentences built from parts (like Balance Bench's working) are functions, so
   each language can get its grammar right rather than patching English.
2. The description, controls, option hints and the touch action button (`padAction`) go in the game's
   `meta.<code>.ts` (default export, typed `MetaText`). Most game titles are names and stay as they are
   in languages with the Latin alphabet; Chinese has its own title for each.
   Content that is language-specific, like Word Search's word lists, lives in `strings.ts` too.
3. Check the game at phone width in your language: canvas text doesn't wrap by itself, so shorten it if it
   overflows. For longer text use `wrapLines` (`games/shared/wrap.ts`), which also breaks Chinese, where there are no
   spaces.

- **Assets:** only original work or assets under a license compatible with MIT. Record the source and license of any
  asset in the PR and in `docs/architecture.md#assets`. Never use trademarked game names, logos, artwork or sounds.
- No analytics, trackers, ads, or network calls required for gameplay.

## Code of conduct

Be kind and constructive. Harassment or discrimination of any kind is not tolerated. Maintainers may remove content
or block participants who don’t follow this.
