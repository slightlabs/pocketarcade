# Adding a game

A game is a folder under `src/games/<id>/` (rules, rendering and its `meta.tsx`) plus one line in
`src/registry/index.tsx`.

## 1. Write the rules as pure logic

`src/games/my-game/logic.ts` holds state and a `step` function with **no DOM access**. This makes it easy to unit test.

```ts
export interface MyState { /* ... */ score: number; over: boolean }
export function createMyState(): MyState { /* ... */ }
export function stepMy(state: MyState, dt: number): string[] { /* returns events */ }
```

Use `createRng(seed)` from `shared/math` for randomness so tests are deterministic. For daily content, seed with
`dailySeed()` from `shared/daily` (see Prism).

## 2. Implement the game contract

`src/games/my-game/index.ts` default-exports a `GameFactory`:

```ts
import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext } from '../shared/canvas';
import { createMyState, stepMy } from './logic';

const W = 480; // logical size — must match width/height in meta.tsx
const H = 640;

export default function createMyGame(ctx: GameContext): Game {
  let s = createMyState();

  const update = (dt: number) => {
    stepMy(s, dt);
    ctx.onScore(s.score);
    if (s.over) {
      loop.stop();
      render();
      ctx.onGameOver(s.score);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    // draw in logical coordinates using `palette`
  };

  const loop = createLoop(update, render);
  const reset = () => { loop.stop(); s = createMyState(); ctx.onScore(0); render(); };
  reset();

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) { /* direction | pointer | primary */ },
    dispose: () => loop.stop(),
  };
}
```

### Contract rules

- `reset()` must render one frame without starting; the host shows a *Start* overlay.
- `pause()` freezes simulation. Clear any "held key" state so nothing keeps moving on resume.
- Call `ctx.onGameOver(score)` exactly once per run and stop your loop.
- `dispose()` must stop every loop/timer. Don't add DOM listeners yourself — the host delivers input.
- Use `ctx.settings.sound` (via `beep()`) and respect `ctx.settings.reducedMotion` for screen shake/flashes.
- For phones, add short `haptic(ctx.settings.vibration, ms)` pulses on key moments (sparingly). The host already
  vibrates on game over.
- Optional `ctx.onStatus('Level 2 · Lives 3')` shows a text status line under the HUD.
- Optional progress (the Brain & maths games use it): just before `onGameOver`, call
  `ctx.onProgress(stats, lines)` with this run's counts and up to two short sentences for the game-over screen;
  `ctx.history()` returns earlier runs to compare with. `shared/progress.ts` has a tally, per-topic summaries and
  the usual sentences in each language.
- Optional `ctx.onShareText(text)` (before `onGameOver`) customises the Share button text; the host adds the
  streak and a link. Without it, players share their score.
- If players make things worth sharing (a level, a tune), set `shares: true` in the meta and call
  `ctx.shareCreation(text, code)` from a tap or key press. The link opens `#/play/<id>/<code>`, and the game finds the code in
  `ctx.shared`. Anyone can edit a link, so decode it strictly and fall back politely (see Beetle Code's `decode`).
- If your game has stages that end when the player loses, set `stages: <count>` in the meta and the host saves the ones
  reached and offers them as *Start from*. Build the state in `reset()` from `ctx.stage()`, call `ctx.onStage(n)` as soon as
  stage `n` is reached, and `ctx.onStage(1)` when the whole game is won. If upgrades carry over, pass the state as the second
  argument and restore it from `ctx.stage().data`, after checking it. If `reset()` restores the game's own mid-run save
  instead, call `ctx.onContinue(n)`. See Lumo Leap (simple) and Cannon Crest (with a snapshot). Games with their own level map
  don't need this.
- If your game offers difficulty levels or board sizes (see `variants` below), read `ctx.variant()` when you
  build state, in both the factory and `reset()`. When the player changes it on the start screen, the host disposes the
  game (save under the old option there) and creates a new one; after a game over it applies at the next `reset()`. For Easy / Normal / Hard use `toDifficulty(ctx.variant())` from `src/games/shared/difficulty.ts`, and
  keep the per-level numbers in your pure `logic.ts` so they're unit tested.

### Input

| Action | Source |
| --- | --- |
| `{ type: 'direction', dir, pressed }` | Arrow keys / WASD (press and release), swipes and d-pad (press only). `wasd` is true when it came from the WASD keys, so two players can share a keyboard. |
| `{ type: 'pointer', x, y, phase }` | Pointer position in **logical** coordinates (only if `input.track`). Drags beside the board are reported too (values may fall outside the board; clamp them). Set `input.precise` to accept only touches on the board. With `input.multitouch` every finger is reported separately with an `id` (moves and lifts of all fingers; no tap-to-start), for two players sharing one screen. |
| `{ type: 'primary' }` | Space, or a tap on the canvas (on release; on touch-down with `input.tapOnDown`) |
| `{ type: 'primaryUp' }` | Space released. Use it for hold-to-charge or variable-height jumps; most games ignore it. |

Game controllers need nothing from a game: the D-pad and left stick arrive as `direction`, A as `primary`, LB and RB as Q and E,
and the right stick moves a pointer that behaves like a mouse. A second controller sends `direction` with `wasd: true`. See `src/app/gamepad.ts`.

## 3. Register it

Describe the game in `src/games/my-game/meta.tsx`:

```tsx
import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'my-game',                  // url + storage key; lowercase and dashes
  title: 'My Game',
  description: 'One short sentence.',
  width: 480, height: 640,        // logical size / aspect ratio
  controls: { touch: 'Tap to …', keyboard: 'Arrow keys to …' },
  input: { track: true },         // or { swipe: true, dpad: true }, { tapOnDown: true }, { track: true, precise: true }, { pad: true }
  category: 'puzzle',             // home-screen group: 'words', 'board', 'versus', 'cards', 'puzzle', 'kids', 'brain', 'strategy' or 'arcade'
  daily: true,                    // optional: offers a daily puzzle at #/daily/my-game
  variants: difficulty('Easy hint', 'Normal hint', 'Hard hint'), // optional: shown as a picker on the start screen
  realTime: true,                 // optional: needs quick reactions, so slow mode applies (use createLoop for all timing)
  scoreLabel: 'points',
  load: () => import('./index'),  // keeps the game in its own lazily loaded chunk
};

export default meta;
```

Draw its picture for the home screen in `src/games/my-game/preview.tsx`. The drawings load as one separate chunk after
the first page, so they don't slow it down:

```tsx
import { C, svg } from '../../registry/draw';

export default svg(<>…</>);       // small original SVG on a 120×80 viewBox
```

Then import the game in `src/registry/index.tsx` and add it to `games` where it should appear on the home screen:

```ts
import myGame from '../games/my-game/meta';
// …
export const games: GameMeta[] = [snake, /* … */ myGame];
```

Each variant keeps its own best score. The default choice uses the plain game id, so adding variants to an
existing game keeps players' old records. For a non-difficulty choice, pass your own `{ label, default, choices }`
(2048 uses it for board size). Daily games that everyone plays identically, like Prism, should have none.

With `daily: true`, the game appears under *Today's puzzles* on the home screen and opens at `#/daily/<id>`. There
`ctx.daily` is the puzzle's date (`YYYY-MM-DD`; today, or a past day picked in the calendar at `#/daily`) and `ctx.variant()` is the default level: build the puzzle from
`dailyRng(ctx.daily, '<id>')` (in `src/games/shared/daily.ts`) instead of your usual random generator, in both setup and
`reset()`, so everyone gets the same puzzle. The host keeps a separate best score for each day and a daily streak.

With `challenge: true`, the game-over screen offers *Challenge a friend*: a link (`#/challenge/<id>/<code>`) with the random
seed, the level and the score to beat. Build every new game from `createRng(ctx.seed?.())`, in setup and in `reset()`, and use
a separate generator for anything that depends on what the player does (mixing tiles, say), so both players really get
the same puzzles. Challenge games don't count towards best scores or progress. See Number Forge and Quick Sums.

Keyboard number keys arrive as `{ type: 'digit', value }` (1–9; 0, Backspace and Delete send 0, with `erase: true` for Backspace and Delete). Sudoku uses them; Quick Sums uses `erase` to tell 0 from Backspace.
Word games set `input.letters`: while playing, letter keys arrive as `{ type: 'letter', letter: 'A' }` (upper case),
Enter sends `primary`, and only Esc pauses (P, M, F and R are letters there). Daily Five has an on-screen keyboard
in `shared/keyboard.ts` for touch.
Q and E arrive as `{ type: 'key', key: 'q' | 'e' }` (presses only); Fuse Cube uses them for its two extra directions.

`input.pad` adds touch buttons you hold: `{ move: true }` puts ◀ ▶ on the left and `{ action: 'Jump' }` puts a big
labelled button on the right. They send `direction` left/right/up with `pressed: true` on touch-down and
`pressed: false` on release, so players can use both at once. Add `action2: 'Chomp'` for a second button beside it
that sends `direction` down (translate it with `padAction2`). Lumo Leap uses `{ move: true, action: 'Jump' }`, Dino
Chomp adds `action2: 'Chomp'`; Cragspire
combines its pad with `track: true, noTap: true`, so a tap on the screen isn't treated as the action.

The game is now on the home screen, routable at `#/play/my-game`, and precached for offline use automatically.

## Text in other languages

Read the player's language with `ctx.locale()` (in the factory and in `reset()`), and keep canvas text in a
`strings.ts` beside the game:

```ts
const en = { level: (n: number) => `Level ${n}`, next: 'Next' };
const es: typeof en = { level: (n) => `Nivel ${n}`, next: 'Siguiente' };
const zh: typeof en = { level: (n) => `第 ${n} 关`, next: '下一关' };
export const STRINGS = { en, es, zh };
```

```ts
import { pickStrings } from '../shared/i18n';
let S = pickStrings(STRINGS, ctx.locale()); // falls back to English
```

Translate the start-screen text in `meta.es.ts` and `meta.zh.ts` beside `meta.tsx`: a default-exported `MetaText` with `description`,
`controls`, `scoreLabel` and `choices` (use `opponentEs()` from `registry/kit.es` for the opponent picker). They are
picked up automatically and load only when that language is in use. The Chinese one also needs a `title`.
See CONTRIBUTING for the checklist.

## 4. Test and document

- Add `logic.test.ts` covering scoring, losing and any progression.
- Try it on a small phone (≈360×640) and a desktop with keyboard only.
- Run `npm run media -- --pages <id>` to create the game's screenshot and link preview; the build fails without them. If the game opens on a menu, list it in
  `PAST_MENU` in `scripts/capture-media.mjs` so the picture shows it being played. Its static
  page, in every language, is generated for you.
- Add a row to the games table in `README.md`, under the heading for the game's category, and add a line to `CHANGELOG.md`.

## Checklist

- [ ] Playable with touch and keyboard; no precision gestures required
- [ ] Start, pause, resume, restart and exit all work
- [ ] No page scrolling while playing
- [ ] Status is not conveyed by colour alone
- [ ] All assets original or MIT-compatible, with sources noted
- [ ] Unit tests pass; no console errors
