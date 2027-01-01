# Releases & deployment

For a browser-first PWA, **the deployed website is the release**. GitHub Releases carry version notes and source
archives.

## Continuous deployment

- `.github/workflows/ci.yml` — the quality gate, on every pull request and before every deploy:
  - lint, type-check, unit tests, build, and a bundle-size budget (`scripts/check-size.mjs`);
  - browser tests on a phone and a desktop (`tests/e2e/`): every game loads, starts, takes input and pauses; daily
    puzzles are the same on every visit; the app and every game work offline; no serious accessibility problems (axe);
  - Lighthouse on mobile and desktop, with minimum scores for performance, accessibility, best practices and SEO.
- `.github/workflows/deploy.yml` — on every push to `main`, runs the CI gate, then builds with `BASE_PATH=/<repo>/`
  and deploys `dist/` to GitHub Pages: https://pocketarcade.link/
- `.github/workflows/live-check.yml` — after each deploy and every morning, runs the browser tests against the live
  site and opens an issue if anything fails.
- `.github/workflows/codeql.yml` — GitHub's security scan; `.github/dependabot.yml` — weekly dependency updates.

One-time setup (already done for this repository): *Settings → Pages → Source: GitHub Actions*.

Using a custom domain? Add `public/CNAME`, and change `BASE_PATH` in the deploy workflow to `/`.

## Feedback by email

The Feedback page always links to the GitHub issue forms. To also offer email, add a repository variable named
`FEEDBACK_EMAIL` (*Settings → Secrets and variables → Actions → Variables*) and redeploy. The address is public, so use
an alias such as `feedback@pocketarcade.link` rather than a personal one. The domain needs email forwarding set up first
(MX records at the DNS host); send the alias a test message before adding the variable.

## Cutting a release

1. Update `version` in `package.json` (semver) and add a section to `CHANGELOG.md`.
2. Commit: `git commit -am "Release vX.Y.Z"` and push to `main` (this deploys the site).
3. Tag and publish release notes:

   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   gh release create vX.Y.Z --title "vX.Y.Z" --notes-file <(sed -n '/## \[X.Y.Z\]/,/## \[/p' CHANGELOG.md | sed '$d')
   ```

The app version shown in the footer comes from `package.json`.

## How users get updates

Each deploy produces new content-hashed files. Installed apps and open tabs download the update in the background
and show **"A new version of PocketArcade is available — Reload"**. Nothing changes mid-game; if the user ignores
it, the new version is used next time the app starts fresh.

## Release checklist (v0.1.0 quality bar)

- [ ] All games start, pause, restart and exit reliably
- [ ] Touch controls comfortable on small screens; no accidental page scroll
- [ ] Keyboard controls and visible focus work on desktop
- [ ] Scores persist, and the app works when storage is blocked
- [ ] App shell and games work offline after the first load
- [ ] Install tested on Android; iOS *Add to Home Screen* guidance accurate
- [ ] No console errors; loops and listeners cleaned up when leaving a game
- [ ] README, docs, license, changelog and contributing guide up to date
