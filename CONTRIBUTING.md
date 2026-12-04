# Contributing to PocketArcade

Thanks for helping! PocketArcade values **a few polished games over many rushed ones**, so please read this before
starting larger work.

## Ways to help

- **Report a bug** — use the *Bug report* issue template. Include device, browser and steps to reproduce.
- **Request a game** — use the *Game request* template. Explain how it plays with both touch and keyboard.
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
- User-facing UI strings go in `src/app/strings.ts`.
- **Assets:** only original work or assets under a license compatible with MIT. Record the source and license of any
  asset in the PR and in `docs/architecture.md#assets`. Never use trademarked game names, logos, artwork or sounds.
- No analytics, trackers, ads, or network calls required for gameplay.

## Code of conduct

Be kind and constructive. Harassment or discrimination of any kind is not tolerated. Maintainers may remove content
or block participants who don’t follow this.
