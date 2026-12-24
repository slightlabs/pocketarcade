/**
 * The contract every PocketArcade game implements.
 *
 * The host (GamePage) owns the canvas element, sizing, input wiring, overlays
 * and persistence. A game owns only its own state, simulation and rendering.
 * See docs/adding-a-game.md for a walkthrough.
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

/** Normalised input delivered to games, independent of device. */
export type InputAction =
  /** Arrow keys / WASD / swipe / on-screen d-pad. `pressed` is false on key release. */
  | { type: 'direction'; dir: Direction; pressed: boolean; /** Came from WASD, so two players can share a keyboard. */ wasd?: boolean }
  /** Pointer position in logical game coordinates (0..width, 0..height). */
  | { type: 'pointer'; x: number; y: number; phase: 'down' | 'move' | 'up'; /** Finger id, only with `input.multitouch`. */ id?: number }
  /** Primary action: Space, Enter-free tap on the canvas (e.g. launch ball). */
  | { type: 'primary' }
  /** Space released, or the on-screen Jump button let go (for variable-height jumps). */
  | { type: 'primaryUp' }
  /**
   * Number keys 1–9; 0, Backspace and Delete send 0 (clear). Key presses only.
   * `erase` is true for Backspace and Delete, for games where 0 is a real digit.
   */
  | { type: 'digit'; value: number; erase?: boolean }
  /** Q or E pressed (Fuse Cube's two extra directions). Key presses only. */
  | { type: 'key'; key: 'q' | 'e' }
  /** A typed letter A–Z, upper case, only for games with `input.letters`. Key presses only. */
  | { type: 'letter'; letter: string };

export interface GameSettings {
  sound: boolean;
  reducedMotion: boolean;
  vibration: boolean;
}

/** One finished run, kept on the device for progress summaries. */
export interface RunRecord {
  /** Local date, YYYY-MM-DD. */
  day: string;
  score: number;
  /** Counts the game chose to keep, e.g. { correct: 24, 'ok:x7': 3, 'miss:x7': 1 }. */
  stats: Record<string, number>;
}

export interface GameContext {
  canvas: HTMLCanvasElement;
  settings: GameSettings;
  /**
   * The player's chosen option for this game (an id from the registry's
   * `variants`, e.g. 'easy' or '4'), or '' if the game has none. Read it when
   * building state. Changing it on the start screen disposes the game and
   * creates a new one; after a game over it applies at the next reset().
   */
  variant(): string;
  /**
   * The player's language code (e.g. 'en', 'es'). Pick the game's strings
   * with pickStrings() from shared/i18n.ts when building state.
   */
  locale(): string;
  /**
   * For games with `stages` in their meta: the stage to start from (from 1),
   * chosen by the player among those reached, with the snapshot passed to
   * onStage() for it (null if none). It comes from storage, so check it. Read
   * it in reset() as well as when first building state.
   */
  stage?(): { n: number; data: unknown };
  /**
   * The player reached stage `n` (from 1): the host saves it so a later game
   * can start there. Games that carry things between stages pass their state
   * as plain JSON; it is copied. Call with 1 when the whole game is won.
   */
  onStage?(n: number, data?: unknown): void;
  /** reset() restored the game's own unfinished save, on stage `n`, instead of starting at stage(). */
  onContinue?(n: number): void;
  /** Report the current score whenever it changes. */
  onScore(score: number): void;
  /**
   * Optional: this game's earlier finished runs for the current option (oldest
   * first, at most 30), from games that report progress.
   */
  history?(): RunRecord[];
  /**
   * Optional, just before onGameOver: counts for this run to keep in its
   * history, and up to two short lines about the player's progress, shown on
   * the game-over screen beside a chart of recent scores.
   */
  onProgress?(stats: Record<string, number>, lines: string[]): void;
  /** Report the end of a run. The host shows the game-over overlay. */
  onGameOver(finalScore: number): void;
  /** Optional short status text shown in the HUD (e.g. "Lives 3", "Level 2"). */
  onStatus?(status: string): void;
  /**
   * Optional custom text for the Share button, set before onGameOver
   * (e.g. a spoiler-free daily result). The host appends the game link.
   */
  onShareText?(text: string): void;
  /**
   * Set (as 'YYYY-MM-DD') when this is the daily puzzle: build the puzzle
   * from dailyRng(daily, gameId) so everyone gets the same one that day.
   */
  daily?: string;
  /**
   * For games with `challenge` in their meta: the random seed for the game now
   * being built. Call it once per new game (in setup and in reset()). A friend's
   * challenge gives the friend's seed each time; otherwise it is a new one.
   */
  seed?(): number;
  /**
   * Set when the player followed a link to something another player made: the
   * code passed to shareCreation(). It comes from a URL, so check it strictly.
   */
  shared?: string;
  /**
   * Optional: share something the player made, as a link that carries `code`
   * (URL-safe characters only). Call it straight from a tap or key press.
   * Needs `shares: true` in the game's meta.
   */
  shareCreation?(text: string, code: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'>;
}

export interface Game {
  /** Begin (or begin again after reset) the simulation loop. */
  start(): void;
  /** Freeze simulation; the last frame stays visible. */
  pause(): void;
  /** Continue after pause(). Only called after an explicit user action. */
  resume(): void;
  /** Return to the initial state without starting. Renders one frame. */
  reset(): void;
  /** Canvas backing store was resized; redraw at the new scale. */
  resize(): void;
  handleInput(action: InputAction): void;
  /** Stop loops and release everything. The instance is never reused. */
  dispose(): void;
}

export type GameFactory = (ctx: GameContext) => Game;

/** Each game module's default export. */
export interface GameModule {
  default: GameFactory;
}
