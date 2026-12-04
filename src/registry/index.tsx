import type { ReactNode } from 'react';
import type { GameModule } from '../games/shared/contract';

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
    /**
     * Touch buttons you hold: `move` adds ◀ ▶ on the left (left/right directions);
     * `action` labels a big button on the right that sends direction 'up'.
     */
    pad?: { move?: boolean; action?: string };
    /** Don't treat a tap on the board as the primary action (drag-to-steer games). */
    noTap?: boolean;
  };
  /**
   * Optional player choice shown on the start screen (difficulty or board
   * size). Each choice keeps its own best score; the default choice uses the
   * plain game id so scores from before variants existed carry over.
   */
  variants?: Variants;
  /** Home-screen group. */
  category: Category;
  /** Offers a daily puzzle (same for everyone each day) at #/daily/<id>. */
  daily?: boolean;
  /** Unit used in score text, e.g. "points". */
  scoreLabel: string;
  preview: ReactNode;
  /** Lazy-loaded so each game is its own chunk. */
  load: () => Promise<GameModule>;
}

export type Category = 'cards' | 'puzzle' | 'brain' | 'strategy' | 'arcade';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'cards', label: 'Cards & tiles' },
  { id: 'puzzle', label: 'Puzzles' },
  { id: 'brain', label: 'Brain & maths' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'arcade', label: 'Arcade' },
];

/** Storage key for a day's best on the daily puzzle. */
export const dailyKey = (id: string, day: string) => `${id}:daily:${day}`;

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

const difficulty = (easy: string, normal: string, hard: string): Variants => ({
  label: 'Difficulty',
  default: 'normal',
  choices: [
    { id: 'easy', label: 'Easy', hint: easy },
    { id: 'normal', label: 'Normal', hint: normal },
    { id: 'hard', label: 'Hard', hint: hard },
  ],
});

/** The player's valid choice for a game ('' when it has no variants). */
export function variantFor(meta: GameMeta, chosen: Record<string, string>): string {
  const v = meta.variants;
  if (!v) return '';
  const id = chosen[meta.id];
  return v.choices.some((c) => c.id === id) ? id! : v.default;
}

/** Storage key for best scores of a game + variant. */
export function scoreKey(meta: GameMeta, variant: string): string {
  return !meta.variants || variant === meta.variants.default ? meta.id : `${meta.id}:${variant}`;
}

/** Label for a non-default variant (for HUD and share text), else ''. */
export function variantLabel(meta: GameMeta, variant: string): string {
  if (!meta.variants || variant === meta.variants.default) return '';
  return meta.variants.choices.find((c) => c.id === variant)?.label ?? '';
}

const C = { bg: '#0b1530', cyan: '#2dd4bf', teal: '#14b8a6', amber: '#fbbf24', red: '#f87171', text: '#e6edf7', panel: '#16264d' };

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 120 80" role="img" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
    <rect width="120" height="80" fill={C.bg} />
    {children}
  </svg>
);

export const games: GameMeta[] = [
  {
    id: 'snake',
    category: 'arcade',
    title: 'Snake',
    description: 'Eat, grow, and don’t bite your own tail.',
    width: 480,
    height: 480,
    controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
    input: { swipe: true, dpad: true },
    variants: difficulty('Slower, and the edges wrap around', 'Speeds up as you grow', 'Fast from the first move'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="20" y="40" width="50" height="8" fill={C.teal} />
        <rect x="62" y="24" width="8" height="24" fill={C.teal} />
        <rect x="62" y="24" width="22" height="8" fill={C.cyan} />
        <rect x="96" y="25" width="6" height="6" fill={C.amber} />
      </>,
    ),
    load: () => import('../games/snake'),
  },
  {
    id: 'brick-breaker',
    category: 'arcade',
    title: 'Brick Breaker',
    description: 'Bounce the ball and clear every brick.',
    width: 480,
    height: 640,
    controls: { touch: 'Drag to move · tap to launch', keyboard: '← → to move · Space to launch' },
    input: { track: true },
    variants: difficulty('5 lives, wider paddle, slower ball', '3 lives', '2 lives, narrow paddle, faster ball'),
    scoreLabel: 'points',
    preview: svg(
      <>
        {[0, 1, 2].map((r) =>
          [0, 1, 2, 3, 4, 5].map((c) => (
            <rect key={`${r}-${c}`} x={8 + c * 18} y={8 + r * 9} width="15" height="6" fill={[C.red, C.amber, C.cyan][r]} />
          )),
        )}
        <circle cx="70" cy="50" r="3" fill={C.text} />
        <rect x="48" y="68" width="26" height="4" fill={C.cyan} />
      </>,
    ),
    load: () => import('../games/brick-breaker'),
  },
  {
    id: 'pong',
    category: 'arcade',
    title: 'Pong vs. CPU',
    description: 'Outplay the computer, set after set.',
    width: 480,
    height: 640,
    controls: { touch: 'Drag to move your paddle', keyboard: '← → or A D to move' },
    input: { track: true },
    variants: difficulty('A forgiving opponent', 'The CPU sharpens each set', 'A sharp CPU from the first serve'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="46" y="8" width="28" height="4" fill={C.amber} />
        {[4, 24, 44, 64, 84, 104].map((x) => (
          <rect key={x} x={x} y="39" width="10" height="2" fill={C.panel} />
        ))}
        <circle cx="78" cy="30" r="3" fill={C.text} />
        <rect x="40" y="68" width="28" height="4" fill={C.cyan} />
      </>,
    ),
    load: () => import('../games/pong'),
  },
  {
    id: 'tile-fuse',
    category: 'puzzle',
    title: 'Tile Fuse',
    description: 'Slide the board, fuse matching tiles, climb the levels.',
    width: 480,
    height: 480,
    controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
    input: { swipe: true, dpad: true },
    variants: {
      label: 'Board',
      default: '5',
      choices: [
        { id: '4', label: '4×4', hint: 'Tight board, tougher' },
        { id: '5', label: '5×5', hint: 'The classic board' },
        { id: '6', label: '6×6', hint: 'Roomy and relaxed' },
      ],
    },
    scoreLabel: 'points',
    preview: svg(
      <>
        {[0, 1, 2, 3, 4].map((r) =>
          [0, 1, 2, 3, 4].map((c) => (
            <rect key={`${r}-${c}`} x={35 + c * 10.5} y={14 + r * 10.5} width="9" height="9" rx="1.5" fill={C.panel} />
          )),
        )}
        <rect x="35" y="14" width="9" height="9" rx="1.5" fill="#1e3a6e" />
        <rect x="45.5" y="14" width="9" height="9" rx="1.5" fill="#1e3a6e" />
        <rect x="56" y="24.5" width="9" height="9" rx="1.5" fill={C.teal} />
        <rect x="66.5" y="35" width="9" height="9" rx="1.5" fill={C.cyan} />
        <rect x="77" y="45.5" width="9" height="9" rx="1.5" fill={C.amber} />
        <rect x="45.5" y="56" width="9" height="9" rx="1.5" fill="#2b5a9e" />
      </>,
    ),
    load: () => import('../games/tile-fuse'),
  },
  {
    id: 'fuse-cube',
    category: 'puzzle',
    title: 'Fuse Cube',
    description: 'Tile Fuse in 3D: slide a cube of tiles six ways and fuse matching levels.',
    width: 480,
    height: 720,
    controls: {
      touch: 'Swipe up, down or along the cube’s diagonals, or tap the six arrows',
      keyboard: '↑ ↓ move between layers · ← → and Q E slide along the diagonals (or 7 8 9 / 1 2 3)',
    },
    input: { track: true, noTap: true },
    variants: {
      label: 'Cube',
      default: '3',
      choices: [
        { id: '3', label: '3×3×3', hint: '27 cells, three layers' },
        { id: '4', label: '4×4×4', hint: '64 cells, a long climb' },
      ],
    },
    scoreLabel: 'points',
    preview: svg(
      <>
        <path d="M30 14v48M90 14v48M60 30v48" stroke="#9fb0d0" strokeOpacity="0.35" strokeDasharray="2 3" />
        {[14, 38, 62].map((y) => (
          <path key={y} d={`M60 ${y - 10}L90 ${y}L60 ${y + 10}L30 ${y}z`} fill={C.panel} />
        ))}
        <path d="M60 6L70 9.5L60 13L50 9.5z" fill="#1e3a6e" />
        <path d="M70 34.5L80 38L70 41.5L60 38z" fill={C.teal} />
        <path d="M50 34.5L60 38L50 41.5L40 38z" fill={C.teal} />
        <path d="M60 62L70 65.5L60 69L50 65.5z" fill={C.amber} />
        <path d="M80 58.5L90 62L80 65.5L70 62z" fill="#2b5a9e" />
      </>,
    ),
    load: () => import('../games/fuse-cube'),
  },
  {
    id: 'orbit-hop',
    category: 'arcade',
    title: 'Orbit Hop',
    description: 'Time your launch and hop from orbit to orbit.',
    width: 480,
    height: 640,
    controls: { touch: 'Tap anywhere to launch', keyboard: 'Space or ↑ to launch' },
    input: { tapOnDown: true },
    variants: difficulty('Bigger orbits, slower spin', 'Gaps widen as you climb', 'Tight orbits, fast spin'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <circle cx="38" cy="58" r="20" fill="none" stroke="#9fb0d0" strokeOpacity="0.4" strokeDasharray="3 3" />
        <circle cx="38" cy="58" r="9" fill={C.cyan} />
        <circle cx="86" cy="24" r="16" fill="none" stroke="#9fb0d0" strokeOpacity="0.4" strokeDasharray="3 3" />
        <circle cx="86" cy="24" r="7" fill={C.amber} />
        <path d="M52 44 L72 32" stroke={C.cyan} strokeWidth="2" strokeDasharray="2 3" />
        <path d="M73 27 l4 4 l-4 4 l-4 -4 z" fill={C.text} />
        <circle cx="20" cy="14" r="1" fill={C.text} />
        <circle cx="106" cy="66" r="1" fill={C.text} />
        <circle cx="64" cy="70" r="1" fill={C.text} />
      </>,
    ),
    load: () => import('../games/orbit-hop'),
  },
  {
    id: 'prism',
    category: 'puzzle',
    daily: true,
    title: 'Prism',
    description: 'Daily light puzzle: flip mirrors, mix beams, light every target.',
    width: 480,
    height: 480,
    controls: { touch: 'Tap a mirror to flip it', keyboard: 'Arrows to move · Space to flip' },
    input: { track: true, precise: true },
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="10" y="34" width="10" height="10" rx="2" fill="#1b2b55" />
        <rect x="58" y="6" width="10" height="10" rx="2" fill="#1b2b55" />
        <path d="M20 39 H63 V16" stroke="#f87171" strokeWidth="3" fill="none" />
        <path d="M63 39 V60 H92" stroke="#60a5fa" strokeWidth="3" fill="none" opacity="0.9" />
        <path d="M57 45 L69 33" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
        <circle cx="98" cy="60" r="8" fill="none" stroke="#e879f9" strokeWidth="2.5" />
        <text x="98" y="63.5" fontSize="9" fontWeight="700" textAnchor="middle" fill="#e879f9" fontFamily="monospace">M</text>
      </>,
    ),
    load: () => import('../games/prism'),
  },
  {
    id: 'glowtail',
    category: 'arcade',
    title: 'Glowtail',
    description: 'Swim through the deep, eat glowing orbs, and don’t tangle your tail.',
    width: 480,
    height: 640,
    controls: { touch: 'Drag anywhere: Glowtail swims towards your finger', keyboard: '← → to steer, or point with the mouse' },
    input: { track: true },
    variants: difficulty('Slower, and the edges wrap around', 'Speeds up as you grow', 'Fast from the start'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <path
          d="M18 62 C 34 40, 52 70, 66 48 S 86 26, 92 36"
          fill="none"
          stroke="#6d28d9"
          strokeWidth="7"
          strokeLinecap="round"
          shapeRendering="geometricPrecision"
        />
        <path
          d="M66 48 S 86 26, 92 36"
          fill="none"
          stroke={C.cyan}
          strokeWidth="8"
          strokeLinecap="round"
          shapeRendering="geometricPrecision"
        />
        <circle cx="93" cy="37" r="6" fill="#5eead4" shapeRendering="geometricPrecision" />
        <circle cx="104" cy="58" r="4" fill="#a78bfa" shapeRendering="geometricPrecision" />
        <circle cx="30" cy="22" r="4" fill={C.amber} shapeRendering="geometricPrecision" />
      </>,
    ),
    load: () => import('../games/glowtail'),
  },
  {
    id: 'lumo-leap',
    category: 'arcade',
    title: 'Lumo Leap',
    description: 'Run, jump and stomp through five worlds to light the beacon.',
    width: 480,
    height: 320,
    controls: { touch: 'Hold ◀ ▶ to run, tap Jump (hold for higher)', keyboard: '← → run, Space or ↑ jumps (hold for higher)' },
    input: { pad: { move: true, action: 'Jump' } },
    variants: difficulty('5 lives, slower enemies', '3 lives', '2 lives, faster enemies'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="0" y="62" width="120" height="18" fill="#1c2a4a" />
        <rect x="0" y="62" width="120" height="5" fill={C.teal} />
        <rect x="44" y="40" width="24" height="8" fill="#3c4a70" />
        <rect x="76" y="34" width="10" height="10" fill={C.amber} />
        <rect x="22" y="48" width="12" height="14" rx="4" fill={C.cyan} />
        <rect x="27" y="51" width="5" height="5" fill="#fff" />
        <rect x="27" y="42" width="2" height="6" fill={C.cyan} />
        <rect x="26" y="40" width="4" height="4" fill="#fde047" />
        <rect x="96" y="54" width="12" height="8" rx="3" fill="#f97316" />
        <rect x="56" y="26" width="4" height="4" fill={C.amber} />
      </>,
    ),
    load: () => import('../games/lumo-leap'),
  },
  {
    id: 'neon-rally',
    category: 'arcade',
    title: 'Neon Rally',
    description: 'Race three rivals through traffic for the cup. Three tracks, three nitros each.',
    width: 480,
    height: 640,
    controls: { touch: 'Drag anywhere to steer, tap Nitro for a boost', keyboard: '← → steer, Space or ↑ for nitro' },
    input: { track: true, noTap: true, pad: { action: 'Nitro' } },
    variants: difficulty('Slower rivals, light traffic', 'A fair fight', 'Fast rivals, heavy traffic'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="0" y="0" width="120" height="80" fill="#166534" />
        <rect x="34" y="0" width="52" height="80" fill="#334155" />
        <rect x="30" y="0" width="4" height="80" fill="#ef4444" />
        <rect x="86" y="0" width="4" height="80" fill="#ef4444" />
        <rect x="59" y="4" width="2" height="12" fill="#e2e8f0" />
        <rect x="59" y="30" width="2" height="12" fill="#e2e8f0" />
        <rect x="59" y="56" width="2" height="12" fill="#e2e8f0" />
        <rect x="68" y="12" width="12" height="20" rx="3" fill="#e879f9" />
        <rect x="42" y="46" width="12" height="20" rx="3" fill={C.cyan} />
        <rect x="47" y="46" width="2" height="20" fill="#f8fafc" />
        <rect x="45" y="66" width="6" height="8" fill={C.amber} />
      </>,
    ),
    load: () => import('../games/neon-rally'),
  },
  {
    id: 'glow-chain',
    category: 'puzzle',
    title: 'Glow Chain',
    description: 'Drop pairs of orbs. Link four of a colour to pop them, and set off chains.',
    width: 300,
    height: 600,
    controls: { touch: 'Drag to move, tap to turn, flick down to drop', keyboard: '← → move, ↑ turn, ↓ faster, Space drops' },
    input: { track: true, noTap: true },
    variants: difficulty('4 colours, slow start', '4 colours', '5 colours, fast start'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="36" y="4" width="48" height="74" rx="4" fill="#081129" />
        <circle cx="54" cy="16" r="6" fill="#4ade80" shapeRendering="geometricPrecision" />
        <circle cx="54" cy="29" r="6" fill="#f87171" shapeRendering="geometricPrecision" />
        <circle cx="42" cy="70" r="6" fill="#60a5fa" shapeRendering="geometricPrecision" />
        <circle cx="54" cy="70" r="6" fill="#60a5fa" shapeRendering="geometricPrecision" />
        <circle cx="66" cy="70" r="6" fill="#fbbf24" shapeRendering="geometricPrecision" />
        <circle cx="78" cy="70" r="6" fill="#fbbf24" shapeRendering="geometricPrecision" />
        <circle cx="42" cy="57" r="6" fill="#60a5fa" shapeRendering="geometricPrecision" />
        <circle cx="66" cy="57" r="6" fill="#f87171" shapeRendering="geometricPrecision" />
        <circle cx="78" cy="57" r="6" fill="#fbbf24" shapeRendering="geometricPrecision" />
        <circle cx="42" cy="44" r="6" fill="#4ade80" shapeRendering="geometricPrecision" />
      </>,
    ),
    load: () => import('../games/glow-chain'),
  },
  {
    id: 'block-fit',
    category: 'puzzle',
    title: 'Block Fit',
    description: 'Drag shapes onto the board. Fill a row or column to clear it.',
    width: 360,
    height: 600,
    controls: { touch: 'Drag a shape onto the board', keyboard: 'Arrows move, Space places (or switches shape)' },
    input: { track: true, noTap: true },
    variants: difficulty('More small shapes', 'A fair mix', 'More big shapes'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="24" y="6" width="72" height="72" rx="5" fill="#081129" />
        <rect x="27" y="63" width="12" height="12" rx="2" fill="#60a5fa" />
        <rect x="39" y="63" width="12" height="12" rx="2" fill="#60a5fa" />
        <rect x="51" y="63" width="12" height="12" rx="2" fill="#4ade80" />
        <rect x="63" y="63" width="12" height="12" rx="2" fill="#4ade80" />
        <rect x="75" y="63" width="12" height="12" rx="2" fill="#4ade80" />
        <rect x="27" y="51" width="12" height="12" rx="2" fill="#fbbf24" />
        <rect x="27" y="39" width="12" height="12" rx="2" fill="#fbbf24" />
        <rect x="39" y="51" width="12" height="12" rx="2" fill="#fbbf24" />
        <rect x="75" y="51" width="12" height="12" rx="2" fill="#f87171" />
        <rect x="75" y="39" width="12" height="12" rx="2" fill="#f87171" />
        <rect x="63" y="27" width="12" height="12" rx="2" fill="#c084fc" opacity="0.5" />
        <rect x="75" y="27" width="12" height="12" rx="2" fill="#c084fc" opacity="0.5" />
      </>,
    ),
    load: () => import('../games/block-fit'),
  },
  {
    id: 'solitaire',
    category: 'cards',
    title: 'Solitaire',
    description: 'The classic card game. Build the four suits from Ace to King.',
    width: 360,
    height: 640,
    controls: { touch: 'Tap a card to move it, or drag it. Tap the deck to draw', keyboard: '← → pick a pile, Space moves it, ↓ draws, ↑ undoes' },
    input: { track: true, noTap: true },
    variants: {
      label: 'Draw',
      choices: [
        { id: '1', label: 'Draw 1', hint: 'Turn one card at a time' },
        { id: '3', label: 'Draw 3', hint: 'Turn three at a time: the classic challenge' },
      ],
      default: '1',
    },
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="0" y="0" width="120" height="84" fill="#14532d" />
        <rect x="14" y="14" width="26" height="36" rx="3" fill="#1e3a8a" stroke="#ffffff55" />
        <rect x="47" y="20" width="26" height="36" rx="3" fill="#f8fafc" />
        <text x="51" y="32" fontSize="10" fontWeight="800" fill="#dc2626">A</text>
        <text x="60" y="49" fontSize="14" fill="#dc2626">{'\u2665\uFE0E'}</text>
        <rect x="80" y="30" width="26" height="36" rx="3" fill="#f8fafc" />
        <text x="84" y="42" fontSize="10" fontWeight="800" fill="#0f172a">K</text>
        <text x="89" y="59" fontSize="14" fill="#0f172a">{'\u2660\uFE0E'}</text>
      </>,
    ),
    load: () => import('../games/solitaire'),
  },
  {
    id: 'sudoku',
    category: 'puzzle',
    daily: true,
    title: 'Sudoku',
    description: 'Fill the grid so every row, column and box has 1 to 9. A new puzzle every game.',
    width: 360,
    height: 590,
    controls: { touch: 'Tap a cell, then a number', keyboard: 'Arrows move, 1–9 fill, 0 or Backspace erase, Space toggles notes' },
    input: { track: true, noTap: true },
    variants: difficulty('40 clues to start', '32 clues', '26 clues'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="24" y="6" width="72" height="72" fill="#f1f5f9" />
        <path d="M48 6V78M72 6V78M24 30H96M24 54H96" stroke="#1e293b" strokeWidth="2" />
        <path d="M32 6V78M40 6V78M56 6V78M64 6V78M80 6V78M88 6V78M24 14H96M24 22H96M24 38H96M24 46H96M24 62H96M24 70H96" stroke="#94a3b8" strokeWidth="0.5" />
        <rect x="56" y="38" width="8" height="8" fill="#8fc1f0" />
        <text x="26" y="13" fontSize="7" fontWeight="700" fill="#0f172a">5</text>
        <text x="42" y="29" fontSize="7" fontWeight="700" fill="#0f172a">3</text>
        <text x="58" y="45" fontSize="7" fontWeight="700" fill="#1d4ed8">7</text>
        <text x="74" y="21" fontSize="7" fontWeight="700" fill="#0f172a">9</text>
        <text x="82" y="61" fontSize="7" fontWeight="700" fill="#0f172a">1</text>
        <text x="34" y="69" fontSize="7" fontWeight="700" fill="#1d4ed8">8</text>
        <text x="66" y="77" fontSize="7" fontWeight="700" fill="#0f172a">4</text>
      </>,
    ),
    load: () => import('../games/sudoku'),
  },
  {
    id: 'mines',
    category: 'puzzle',
    title: 'Mines',
    description: 'Clear the field without hitting a mine. Numbers tell you how many are next door.',
    width: 360,
    height: 620,
    controls: { touch: 'Tap to dig, hold to flag (or switch to Flag mode)', keyboard: 'Arrows move, Space digs, 0 or Backspace flags' },
    input: { track: true, noTap: true },
    variants: difficulty('9×11, 12 mines', '10×14, 24 mines', '12×17, 42 mines'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="24" y="6" width="72" height="72" fill="#0e1a3a" />
        <rect x="24" y="6" width="36" height="18" fill="#3a5b90" />
        <rect x="78" y="6" width="18" height="36" fill="#3a5b90" />
        <rect x="24" y="60" width="72" height="18" fill="#3a5b90" />
        <text x="30" y="40" fontSize="13" fontWeight="800" fill="#60a5fa">1</text>
        <text x="48" y="40" fontSize="13" fontWeight="800" fill="#4ade80">2</text>
        <text x="66" y="58" fontSize="13" fontWeight="800" fill="#f87171">3</text>
        <text x="66" y="22" fontSize="13" fontWeight="800" fill="#60a5fa">1</text>
        <path d="M84 48V58M84 48L92 51L84 54" stroke="#e2e8f0" strokeWidth="1.5" fill="#f87171" />
      </>,
    ),
    load: () => import('../games/mines'),
  },
  {
    id: 'bubble-pop',
    category: 'arcade',
    title: 'Bubble Pop',
    description: 'Aim, bounce and match three bubbles to pop them. Drop whole clusters for big points.',
    width: 360,
    height: 620,
    controls: { touch: 'Drag to aim, let go to fire. Tap your bubble to swap', keyboard: '← → aim, Space fires, ↓ swaps' },
    input: { track: true, noTap: true },
    variants: difficulty('4 colours, slow ceiling', '5 colours', '6 colours, fast ceiling'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="0" y="0" width="120" height="84" fill="#141a3e" />
        <circle cx="20" cy="12" r="9" fill="#f87171" />
        <circle cx="38" cy="12" r="9" fill="#f87171" />
        <circle cx="56" cy="12" r="9" fill="#60a5fa" />
        <circle cx="74" cy="12" r="9" fill="#4ade80" />
        <circle cx="92" cy="12" r="9" fill="#fbbf24" />
        <circle cx="29" cy="28" r="9" fill="#60a5fa" />
        <circle cx="47" cy="28" r="9" fill="#fbbf24" />
        <circle cx="65" cy="28" r="9" fill="#4ade80" />
        <circle cx="83" cy="28" r="9" fill="#4ade80" />
        <path d="M60 74L72 46" stroke="#4ade80" strokeWidth="2" strokeDasharray="2 5" />
        <circle cx="60" cy="74" r="9" fill="#4ade80" />
      </>,
    ),
    load: () => import('../games/bubble-pop'),
  },
  {
    id: 'mahjong',
    category: 'cards',
    daily: true,
    title: 'Mahjong',
    description: 'Match pairs of free tiles to clear the stack. Every deal can be solved.',
    width: 360,
    height: 600,
    controls: { touch: 'Tap two matching free tiles', keyboard: '← → pick a free tile, Space selects, ↑ hint, ↓ undo, 0 shuffles' },
    input: { track: true, noTap: true },
    variants: difficulty('72 tiles', '108 tiles', '136 tiles'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="0" y="0" width="120" height="84" fill="#134e4a" />
        <rect x="23" y="23" width="24" height="32" rx="3" fill="#9a8f74" />
        <rect x="20" y="20" width="24" height="32" rx="3" fill="#fbf8ef" />
        <circle cx="32" cy="30" r="3.5" fill="#1d4ed8" />
        <circle cx="32" cy="42" r="3.5" fill="#b91c1c" />
        <rect x="51" y="19" width="24" height="32" rx="3" fill="#9a8f74" />
        <rect x="48" y="16" width="24" height="32" rx="3" fill="#fde68a" />
        <text x="60" y="38" fontSize="16" fontWeight="700" fill="#b91c1c" textAnchor="middle">中</text>
        <rect x="79" y="23" width="24" height="32" rx="3" fill="#9a8f74" />
        <rect x="76" y="20" width="24" height="32" rx="3" fill="#fbf8ef" />
        <rect x="86" y="25" width="4" height="22" rx="2" fill="#15803d" />
      </>,
    ),
    load: () => import('../games/mahjong'),
  },
  {
    id: 'word-search',
    category: 'puzzle',
    daily: true,
    title: 'Word Search',
    description: 'Find the hidden words on a theme. Drag across the letters to circle them.',
    width: 360,
    height: 600,
    controls: { touch: 'Drag across a word, or tap its first and last letters', keyboard: 'Arrows move, Space marks the start and end, 0 for a hint' },
    input: { track: true, noTap: true },
    variants: difficulty('8×8, across and down', '10×10, with diagonals', '11×11, any direction'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="18" y="4" width="84" height="76" rx="4" fill="#f1f5f9" />
        <path d="M30 18H78" stroke="#4ade80" strokeWidth="11" strokeLinecap="round" opacity="0.5" />
        <path d="M30 32L66 68" stroke="#fbbf24" strokeWidth="11" strokeLinecap="round" opacity="0.5" />
        <text x="60" y="22" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">MOON</text>
        <text x="60" y="36" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">SKAE</text>
        <text x="60" y="50" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">RTUP</text>
        <text x="60" y="64" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">LIER</text>
        <text x="60" y="78" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">GOAN</text>
      </>,
    ),
    load: () => import('../games/word-search'),
  },
  {
    id: 'lumen-ward',
    category: 'strategy',
    title: 'Lumen Ward',
    description: 'Build towers that shape the maze, and keep the shadows from your lantern for twenty waves.',
    width: 360,
    height: 640,
    controls: {
      touch: 'Pick a tower, then tap the board to build. Tap a tower to upgrade or sell it',
      keyboard: 'Arrows move, 1–4 build, 5 upgrades, 0 sells, Space starts the wave or changes speed',
    },
    input: { track: true, noTap: true },
    variants: difficulty('More lives and gold', 'A fair fight', 'Tough shadows, fewer lives'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="0" y="0" width="120" height="80" fill="#0e1a3a" />
        <path d="M60 4V26H22V48H98V68H60" stroke="#a78bfa" strokeWidth="3" strokeDasharray="3 4" fill="none" opacity="0.7" />
        <rect x="36" y="30" width="14" height="14" rx="3" fill="#1e2b52" />
        <path d="M43 32L49 42H37Z" fill="#2dd4bf" />
        <rect x="70" y="30" width="14" height="14" rx="3" fill="#1e2b52" />
        <circle cx="77" cy="37" r="4.5" fill="none" stroke="#a78bfa" strokeWidth="2" />
        <rect x="70" y="52" width="14" height="14" rx="3" fill="#1e2b52" />
        <path d="M77 53L82 59L77 65L72 59Z" fill="#fbbf24" />
        <circle cx="30" cy="48" r="5" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="1.5" />
        <circle cx="60" cy="72" r="7" fill="#fde047" opacity="0.35" />
        <rect x="57" y="67" width="6" height="10" rx="2" fill="#fde047" />
      </>,
    ),
    load: () => import('../games/lumen-ward'),
  },
  {
    id: 'bloom',
    category: 'strategy',
    title: 'Bloom',
    description: 'Plant seeds and let the garden grow your way. Outgrow the computer to win.',
    width: 360,
    height: 600,
    controls: { touch: 'Tap soil to preview, tap again to plant', keyboard: 'Arrows move, Space plants, 0 undoes' },
    input: { track: true, noTap: true },
    variants: difficulty('A relaxed gardener', 'Plans each round', 'Thinks a round ahead'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="14" y="2" width="92" height="76" rx="6" fill="#132a1f" />
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4].map((c) => <rect key={`${c}${r}`} x={18 + c * 17.6} y={6 + r * 17.6} width="15" height="15" rx="3" fill={(r + c) % 2 ? '#2a211c' : '#33281f'} />),
        )}
        {[
          [0, 0, '#2dd4bf'],
          [1, 0, '#2dd4bf'],
          [0, 1, '#2dd4bf'],
          [1, 1, '#2dd4bf'],
          [2, 2, '#2dd4bf'],
          [4, 0, '#fb7185'],
          [3, 1, '#fb7185'],
          [4, 1, '#fb7185'],
          [3, 3, '#fb7185'],
          [4, 3, '#fb7185'],
        ].map(([c, r, f]) => (
          <circle key={`f${c}${r}`} cx={25.5 + (c as number) * 17.6} cy={13.5 + (r as number) * 17.6} r="5.5" fill={f as string} />
        ))}
        <rect x="88.4" y="41.2" width="15" height="15" rx="3" fill="#475569" />
      </>,
    ),
    load: () => import('../games/bloom'),
  },
  {
    id: 'ember-front',
    category: 'strategy',
    title: 'Ember Front',
    description: 'Pocket tactics: four units, one move a turn. Break the enemy line across eight battles.',
    width: 360,
    height: 640,
    controls: {
      touch: 'Tap a unit, tap where it should go, then tap an enemy to attack',
      keyboard: 'Arrows move the cursor, Space selects, 5 ends the turn, 0 goes back',
    },
    input: { track: true, noTap: true },
    variants: difficulty('A careless commander', 'Thinks a move ahead', 'Thinks two moves ahead'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="20" y="0" width="80" height="80" fill="#231d1a" />
        <rect x="20" y="0" width="80" height="16" fill="#fb923c" opacity="0.12" />
        <rect x="20" y="64" width="80" height="16" fill="#2dd4bf" opacity="0.12" />
        <rect x="52" y="34" width="16" height="12" rx="4" fill="#44403c" />
        <circle cx="44" cy="12" r="8" fill="#9a3412" stroke="#fb923c" strokeWidth="2" />
        <circle cx="76" cy="20" r="8" fill="#9a3412" stroke="#fb923c" strokeWidth="2" />
        <circle cx="36" cy="56" r="8" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />
        <circle cx="62" cy="64" r="8" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />
        <circle cx="84" cy="46" r="8" fill="#0f766e" stroke="#fbbf24" strokeWidth="2.5" />
        <path d="M84 38L76 26" stroke="#fde68a" strokeWidth="2" />
        <circle cx="76" cy="20" r="11" fill="none" stroke="#f87171" strokeWidth="2" />
      </>,
    ),
    load: () => import('../games/ember-front'),
  },
  {
    id: 'market-day',
    category: 'strategy',
    daily: true,
    title: 'Market Day',
    description: 'Fifteen days to trade grain, cloth, glass and spice. Read the news, buy low, sell high.',
    width: 360,
    height: 640,
    controls: {
      touch: 'Tap Buy and Sell on each good, then Next day',
      keyboard: '↑ ↓ pick a good, → buys, ← sells, 5 buys max, 0 sells all, Space for the next day',
    },
    input: { track: true, noTap: true },
    variants: difficulty('More gold, news 3 days ahead', 'News 2 days ahead', 'Less gold, news a day ahead, wilder prices'),
    scoreLabel: 'gold',
    preview: svg(
      <>
        <rect x="8" y="6" width="104" height="68" rx="6" fill="#111d3d" />
        <path d="M16 54L30 46L44 50L58 30L72 36L86 18L104 24" stroke="#fbbf24" strokeWidth="3" fill="none" />
        <path d="M16 62L30 60L44 64L58 56L72 60L86 52L104 56" stroke="#60a5fa" strokeWidth="2" fill="none" opacity="0.8" />
        <circle cx="86" cy="18" r="4" fill="#fbbf24" />
        <text x="18" y="22" fontSize="12" fontWeight="800" fill="#fbbf24">◆ 640</text>
      </>,
    ),
    load: () => import('../games/market-day'),
  },
  {
    id: 'three-lanes',
    category: 'strategy',
    title: 'Three Lanes',
    description: 'A card duel of bluffing and budgeting: nine cards, three lanes, one hidden play a round.',
    width: 360,
    height: 640,
    controls: { touch: 'Tap a card, then tap a lane', keyboard: '1–9 pick a card, ← → pick a lane, Space plays it' },
    input: { track: true, noTap: true },
    variants: difficulty('Plays loosely', 'Weighs its options', 'Reads the whole hand'),
    scoreLabel: 'points',
    preview: svg(
      <>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={10 + i * 35} y="4" width="30" height="72" rx="5" fill={i === 2 ? '#1a1838' : '#111d3d'} stroke={i === 0 ? '#2dd4bf' : i === 1 ? '#fb923c' : '#334155'} strokeWidth="1.5" />
        ))}
        <rect x="16" y="10" width="18" height="13" rx="3" fill="#7c2d12" />
        <rect x="51" y="10" width="18" height="13" rx="3" fill="#7c2d12" />
        <rect x="51" y="25" width="18" height="13" rx="3" fill="#7c2d12" />
        <rect x="16" y="56" width="18" height="13" rx="3" fill="#0f766e" />
        <rect x="16" y="41" width="18" height="13" rx="3" fill="#0f766e" />
        <rect x="86" y="56" width="18" height="13" rx="3" fill="#0f766e" />
        <text x="25" y="20" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">4</text>
        <text x="25" y="66" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">9</text>
        <text x="25" y="51" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">2</text>
        <text x="60" y="20" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">8</text>
        <text x="60" y="35" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">5</text>
        <text x="95" y="66" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">1</text>
        <text x="95" y="42" fontSize="9" fill="#c4b5fd" textAnchor="middle">☾</text>
      </>,
    ),
    load: () => import('../games/three-lanes'),
  },
  {
    id: 'drift-garden',
    category: 'puzzle',
    daily: true,
    title: 'Drift Garden',
    description: 'Daily sliding puzzle: every swipe moves every seed. Plant each one in its pot.',
    width: 360,
    height: 500,
    controls: { touch: 'Swipe or use the arrow pad · Undo and Restart below the garden', keyboard: 'Arrow keys or WASD · 0 or Backspace to undo' },
    input: { swipe: true, dpad: true, track: true, noTap: true },
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="14" y="4" width="92" height="72" rx="8" fill="#0f2a1b" />
        {[0, 1, 2, 3].map((c) =>
          [0, 1, 2].map((r) => (
            <rect key={`${c}${r}`} x={17 + c * 22} y={7 + r * 22} width="20" height="20" rx="4" fill={(c + r) % 2 ? '#173a26' : '#1a422b'} />
          )),
        )}
        <ellipse cx="49" cy="40" rx="7" ry="6" fill="#64748b" />
        <path d="M66 31h14l-2 12h-10z" fill="#9a4a2c" />
        <circle cx="73" cy="37" r="3" fill="none" stroke="#fb7185" strokeWidth="1.5" />
        <circle cx="27" cy="17" r="5" fill="#fb7185" />
        <path d="M27 61l5 8h-10z" fill="#60a5fa" />
        <path d="M34 17h22" stroke="#fb7185" strokeWidth="1.5" strokeDasharray="2 3" opacity="0.7" />
        <circle cx="95" cy="62" r="3" fill="#fbbf24" />
        <circle cx="99" cy="58" r="3" fill="#fbbf24" />
        <circle cx="91" cy="58" r="3" fill="#fbbf24" />
        <circle cx="95" cy="57" r="2" fill="#fef3c7" />
      </>,
    ),
    load: () => import('../games/drift-garden'),
  },
  {
    id: 'number-forge',
    category: 'brain',
    daily: true,
    title: 'Number Forge',
    description: 'Combine six numbers with + − × ÷ to hit the target. Five rounds, or a daily set.',
    width: 400,
    height: 640,
    controls: { touch: 'Tap a number, an operation, then another number', keyboard: '1–6 pick numbers · arrows and Space for everything else · 0 undoes' },
    input: { track: true, noTap: true },
    variants: difficulty('Small numbers, targets up to 60', 'Targets 101–500 with big numbers', 'Targets up to 999, one big number'),
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="30" y="6" width="60" height="22" rx="5" fill={C.panel} />
        <text x="60" y="22" textAnchor="middle" fontSize="15" fontWeight="800" fill={C.amber} fontFamily="monospace">347</text>
        {[25, 7, 3, 8, 50, 2].map((n, i) => (
          <g key={i}>
            <rect x={22 + (i % 3) * 27} y={34 + Math.floor(i / 3) * 21} width="23" height="17" rx="3" fill={i === 1 ? '#134e4a' : C.panel} stroke={i === 1 ? C.cyan : 'none'} />
            <text x={33.5 + (i % 3) * 27} y={46.5 + Math.floor(i / 3) * 21} textAnchor="middle" fontSize="10" fontWeight="700" fill={C.text} fontFamily="monospace">{n}</text>
          </g>
        ))}
      </>,
    ),
    load: () => import('../games/number-forge'),
  },
  {
    id: 'pattern-sense',
    category: 'brain',
    title: 'Pattern Sense',
    description: 'IQ-style puzzles: find the next number or the missing piece. Learn the rule after each answer.',
    width: 400,
    height: 640,
    controls: { touch: 'Tap one of the four answers', keyboard: '1–4 answer · arrows and Space also work' },
    input: { track: true, noTap: true },
    variants: difficulty('Starts with simple steps', 'Starts at level 2', 'Starts at level 4: primes, woven sequences'),
    scoreLabel: 'points',
    preview: svg(
      <>
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <rect key={`${r}${c}`} x={33 + c * 19} y={8 + r * 22} width="17" height="20" rx="3" fill={r === 2 && c === 2 ? '#101c3a' : C.panel} stroke={r === 2 && c === 2 ? C.amber : 'none'} strokeDasharray="2 2" />
          )),
        )}
        <circle cx="41.5" cy="18" r="5" fill={C.cyan} />
        <path d="M60.5 13l5 9h-10z" fill={C.amber} />
        <rect x="75" y="14" width="8" height="8" fill="#a78bfa" />
        <path d="M41.5 35l5 9h-10z" fill="none" stroke={C.amber} strokeWidth="1.5" />
        <rect x="56.5" y="36" width="8" height="8" fill="none" stroke="#a78bfa" strokeWidth="1.5" />
        <circle cx="79" cy="40" r="5" fill="none" stroke={C.cyan} strokeWidth="1.5" />
        <rect x="37.5" y="58" width="8" height="8" fill={C.panel} stroke="#a78bfa" strokeWidth="1.5" strokeDasharray="1.5 1.5" />
        <circle cx="60.5" cy="62" r="5" fill={C.panel} stroke={C.cyan} strokeWidth="1.5" strokeDasharray="1.5 1.5" />
        <text x="79" y="66" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.amber} fontFamily="monospace">?</text>
      </>,
    ),
    load: () => import('../games/pattern-sense'),
  },
  {
    id: 'quick-sums',
    category: 'brain',
    title: 'Quick Sums',
    description: 'Sixty seconds of mental maths: times tables, mixed sums or fractions. Keep the streak going.',
    width: 400,
    height: 640,
    controls: { touch: 'Tap the number pad (answers check themselves) or one of four answers', keyboard: 'Type the answer · Backspace fixes a digit · 1–4 for fractions' },
    input: { track: true, noTap: true },
    variants: {
      label: 'Practice',
      default: 'mixed',
      choices: [
        { id: 'tables', label: 'Tables', hint: 'Times tables and their division facts' },
        { id: 'mixed', label: 'Mixed', hint: '+ − × ÷, harder as you go' },
        { id: 'fractions', label: 'Fractions', hint: 'Simplify, add and take parts of numbers' },
      ],
    },
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="14" y="8" width="70" height="5" rx="2.5" fill={C.panel} />
        <rect x="14" y="8" width="46" height="5" rx="2.5" fill={C.cyan} />
        <text x="104" y="14" textAnchor="end" fontSize="8" fontWeight="700" fill={C.text} fontFamily="monospace">42s</text>
        <text x="48" y="40" textAnchor="middle" fontSize="16" fontWeight="800" fill={C.text} fontFamily="monospace">7×8=</text>
        <rect x="76" y="26" width="30" height="20" rx="4" fill="#101c3a" />
        <text x="91" y="41" textAnchor="middle" fontSize="14" fontWeight="800" fill={C.amber} fontFamily="monospace">56</text>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={24 + (i % 3) * 25} y={53 + Math.floor(i / 3) * 12} width="22" height="10" rx="2" fill={C.panel} />
        ))}
      </>,
    ),
    load: () => import('../games/quick-sums'),
  },
  {
    id: 'balance-bench',
    category: 'brain',
    title: 'Balance Bench',
    description: 'Algebra with pictures: read the balanced scales and work out what each shape weighs.',
    width: 400,
    height: 700,
    controls: { touch: 'Tap a shape below the scales, tap its weight, then Check', keyboard: '← → pick a shape · 1–9 its weight · Space checks' },
    input: { track: true, noTap: true },
    variants: difficulty('Two or three shapes, a clear place to start', 'Three shapes; later, shapes on both sides', 'Up to four shapes; compare scales to crack them'),
    scoreLabel: 'points',
    preview: svg(
      <>
        {[22, 54].map((y) => (
          <g key={y}>
            <path d={`M60 ${y + 2}l7 14h-14z`} fill="#33415f" />
            <rect x="16" y={y} width="88" height="3" rx="1.5" fill="#8a9bbd" />
          </g>
        ))}
        <path d="M26 20l5-9 5 9z" fill={C.amber} />
        <path d="M38 20l5-9 5 9z" fill={C.amber} />
        <path d="M80 11h8l2 9h-12z" fill="#64748b" />
        <text x="84" y="19" textAnchor="middle" fontSize="7" fontWeight="800" fill="#f8fafc" fontFamily="monospace">10</text>
        <path d="M26 52l5-9 5 9z" fill={C.amber} />
        <circle cx="43" cy="47.5" r="4.5" fill={C.cyan} />
        <path d="M80 43h8l2 9h-12z" fill="#64748b" />
        <text x="84" y="51" textAnchor="middle" fontSize="7" fontWeight="800" fill="#f8fafc" fontFamily="monospace">8</text>
        <circle cx="52" cy="73" r="3.5" fill={C.cyan} />
        <text x="66" y="76" textAnchor="middle" fontSize="8" fontWeight="800" fill={C.amber} fontFamily="monospace">=?</text>
      </>,
    ),
    load: () => import('../games/balance-bench'),
  },
];

export const getGame = (id: string): GameMeta | undefined => games.find((g) => g.id === id);

/** A deterministic "game of the day" so the featured card changes daily. */
export function featuredGame(date = new Date()): GameMeta {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return games[day % games.length]!;
}
