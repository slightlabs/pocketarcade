import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'mirror-garden',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Mirror Garden',
  description: 'Plant the other half of the garden so that both sides match across the mirror. Upright, flat and slanted mirrors. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to plant, then Done', keyboard: 'Arrows move, Space plants' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4d7c0f" />
      <rect x="10" y="10" width="50" height="60" fill="#84cc16" /><rect x="60" y="10" width="50" height="60" fill="#a3764a" />
      <path d="M60 4 V76" stroke="#7dd3fc" strokeWidth="5" />
      <circle cx="42" cy="25" r="8" fill="#f472b6" /><circle cx="42" cy="25" r="3" fill="#fde047" /><circle cx="22" cy="50" r="8" fill="#fde047" /><circle cx="22" cy="50" r="3" fill="#b45309" />
      <circle cx="78" cy="25" r="8" fill="#f472b6" /><circle cx="78" cy="25" r="3" fill="#fde047" /><circle cx="98" cy="50" r="8" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
