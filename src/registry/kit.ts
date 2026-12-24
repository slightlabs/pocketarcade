import type { GameModule } from '../games/shared/contract';

/**
 * Types and small helpers for game metadata. Each game's `meta.tsx` builds
 * its registry entry from these; `index.tsx` collects them. Its preview drawing is
 * separate, in `preview.tsx`, so the drawings don't hold up the first page.
 */

export interface GameMeta {
  /** URL-safe id, also used as the storage key for scores. */
  id: string;
  title: string;
  description: string;
  /** Logical playfield size; the canvas keeps this aspect ratio. */
  width: number;
  height: number;
  controls: { touch: string; keyboard: string };
  input: {
    /** Translate swipes on the canvas into directions. */
    swipe?: boolean;
    /** Send pointer positions (paddle games). */
    track?: boolean;
    /** Show an on-screen d-pad on touch devices. */
    dpad?: boolean;
    /** Fire the primary action on touch-down (timing games). */
    tapOnDown?: boolean;
    /** Only accept touches on the board itself (grid puzzles). */
    precise?: boolean;
    /** Track every finger separately (two players on one screen); pointer actions carry `id`. */
    multitouch?: boolean;
    /**
     * Touch buttons you hold: `move` adds ◀ ▶ on the left (left/right directions);
     * `action` labels a big button on the right that sends direction 'up';
     * `action2` labels a second button beside it that sends direction 'down'.
     */
    pad?: { move?: boolean; action?: string; action2?: string };
    /** Don't treat a tap on the board as the primary action (drag-to-steer games). */
    noTap?: boolean;
    /**
     * Word games: while running, letter keys send `letter` actions and Enter
     * sends `primary` (so WASD, P, M, F and R reach the game; Esc still pauses).
     */
    letters?: boolean;
  };
  /**
   * Optional player choice shown on the start screen (difficulty or board
   * size). Each choice keeps its own best score; the default choice uses the
   * plain game id so scores from before variants existed carry over.
   */
  variants?: Variants;
  /** Main home-screen group. */
  category: Category;
  /** Other groups the game also shows up in (e.g. a deckbuilder under Cards as well as Adventure). */
  also?: Category[];
  /** A long game that saves progress (a career, campaign or level set), as opposed to a quick round. */
  long?: boolean;
  /** How many stages it has, if players can start from any they have reached (see GameContext.stage). */
  stages?: number;
  /** Needs quick reactions, so the slower game speeds in Settings apply. Not for daily puzzles. */
  realTime?: boolean;
  /** Offers a daily puzzle (same for everyone each day) at #/daily/<id>. */
  daily?: boolean;
  /** Players can share things they make: `#/play/<id>/<code>` opens one (see GameContext.shareCreation). */
  shares?: boolean;
  /**
   * Offers "Challenge a friend" after a game: a link to the very same puzzles. The game must build
   * everything random from GameContext.seed, so that nothing the player does changes what comes next.
   */
  challenge?: boolean;
  /** Unit used in score text, e.g. "points". */
  scoreLabel: string;
  /** Lazy-loaded so each game is its own chunk. */
  load: () => Promise<GameModule>;
}

/**
 * The translatable parts of a game's entry. Each game keeps them per language
 * in `meta.<code>.ts` (e.g. `meta.es.ts`), which loads only with that language.
 * Anything left out stays in English. Game titles are names and usually stay as they are.
 */
export interface MetaText {
  title?: string;
  description?: string;
  controls?: { touch: string; keyboard: string };
  scoreLabel?: string;
  /** Legend for a non-difficulty picker, e.g. "Board". */
  variantsLabel?: string;
  /** Per choice id: a translated label and/or hint. */
  choices?: Record<string, { label?: string; hint?: string }>;
  /** Label of the big touch button (`input.pad.action`), e.g. "Jump". */
  padAction?: string;
  /** Label of the second touch button (`input.pad.action2`), e.g. "Chomp". */
  padAction2?: string;
}

export type Category = 'arcade' | 'puzzle' | 'strategy' | 'sim' | 'adventure' | 'sports' | 'cards' | 'board' | 'words' | 'brain' | 'iq' | 'maths' | 'kids' | 'versus';

export interface VariantChoice {
  id: string;
  label: string;
  /** One short line explaining the choice. */
  hint: string;
}

export interface Variants {
  /** Legend for the picker, e.g. "Difficulty". */
  label: string;
  choices: VariantChoice[];
  default: string;
}

export const difficulty = (easy: string, normal: string, hard: string): Variants => ({
  label: 'Difficulty',
  default: 'normal',
  choices: [
    { id: 'easy', label: 'Easy', hint: easy },
    { id: 'normal', label: 'Normal', hint: normal },
    { id: 'hard', label: 'Hard', hint: hard },
  ],
});

/** Opponent picker for board games: three computer levels or two players on one device. */
export const opponent = (easy: string, normal: string, hard: string): Variants => ({
  label: 'Opponent',
  default: 'normal',
  choices: [
    { id: 'easy', label: 'Easy', hint: easy },
    { id: 'normal', label: 'Normal', hint: normal },
    { id: 'hard', label: 'Hard', hint: hard },
    { id: '2p', label: '2P', hint: 'Two players take turns on one device' },
  ],
});
