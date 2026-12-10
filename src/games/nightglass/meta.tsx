import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'nightglass',
  category: 'puzzle',
  also: ['strategy'],
  long: true,
  title: 'Nightglass',
  description: 'A turn-based stealth heist across twenty-four floors of a museum, a manor and a vault. Guards walk their beats and cameras sweep each time you step: read their torchlight, grab every gem and slip out unseen. Undo freely, and beat par for three stars.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Swipe or tap toward a tile to step; arrow pad, Wait, Undo and Restart below',
    keyboard: 'Arrow keys step, Space waits, Q undoes, E restarts',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Fewer guards, shorter torches', 'The full night shift', 'More guards, longer sight'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0f172a" />
      <rect x="10" y="10" width="100" height="60" fill="#475569" />
      <rect x="10" y="36" width="60" height="8" fill="#1e293b" />
      <path d="M86 22l-24 18v-36z" fill="#fde68a" opacity="0.45" />
      <circle cx="88" cy="22" r="6" fill="#1e3a8a" />
      <circle cx="88" cy="20" r="3" fill="#fcd9b6" />
      <path d="M30 18l6 6-6 8-6-8z" fill="#22d3ee" />
      <circle cx="40" cy="58" r="6" fill="#111827" />
      <rect x="36" y="55" width="8" height="2" fill="#f8fafc" />
      <rect x="98" y="56" width="10" height="12" rx="2" fill="#22c55e" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
