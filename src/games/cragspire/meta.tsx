import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cragspire',
  category: 'arcade',
  long: true,
  title: 'Cragspire',
  description: 'Climb an 800-metre spire, ledge by ledge, through foothills, frost caves, a storm-lashed ridge and an ember crown. Dodge spikes, bats and fire vents, ride out the wind, and light campfires to save your climb; trade gems for double jump, dash, glide and extra hearts.',
  width: 360,
  height: 640,
  controls: {
    touch: '◀ ▶ to move, Jump to jump (hold to jump higher or glide), Dash once you have it',
    keyboard: 'Arrow keys move, Up or Space jumps, Down dashes, E opens the campfire trader',
  },
  input: { track: true, noTap: true, pad: { move: true, action: 'Jump', action2: 'Dash' } },
  variants: difficulty('Wider ledges, fewer hazards', 'The honest climb', 'Narrow ledges, more hazards'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1e3a8a" />
      <rect y="40" width="120" height="40" fill="#38bdf8" />
      <path d="M0 80L30 40L50 60L80 20L120 80z" fill="#60a5fa" opacity="0.6" />
      <rect x="0" y="0" width="10" height="80" fill="#44403c" />
      <rect x="110" y="0" width="10" height="80" fill="#44403c" />
      <rect x="20" y="64" width="34" height="8" fill="#78716c" />
      <rect x="20" y="64" width="34" height="2" fill="#4ade80" />
      <rect x="62" y="44" width="30" height="8" fill="#64748b" />
      <rect x="62" y="44" width="30" height="2" fill="#f8fafc" />
      <rect x="30" y="22" width="26" height="8" fill="#52525b" />
      <rect x="42" y="52" width="7" height="9" fill="#ea580c" />
      <circle cx="45.5" cy="49" r="3" fill="#fcd9b6" />
      <path d="M44 54l-8 2" stroke="#dc2626" strokeWidth="2" />
      <path d="M77 36l4 4-4 4-4-4z" fill="#22d3ee" />
      <path d="M40 20q3-10 6 0z" fill="#f97316" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
