import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'triad',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Triad',
  description: 'Three cards make a triad when each feature is all the same or all different. Find every triad on the table, or make the missing card. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap three cards', keyboard: 'Arrows move, Space picks' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#134e4a" />
      <rect x="10" y="18" width="30" height="44" rx="5" fill="#fff" />
      <rect x="45" y="18" width="30" height="44" rx="5" fill="#fff" />
      <rect x="80" y="18" width="30" height="44" rx="5" fill="#fff" />
      <circle cx="25" cy="40" r="8" fill="#dc2626" />
      <path d="M60 24 l8 12 h-16 z M60 42 l8 12 h-16 z" fill="#2563eb" />
      <path d="M89 22 h12 v10 h-12 z M89 35 h12 v10 h-12 z M89 48 h12 v10 h-12 z" fill="#16a34a" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
