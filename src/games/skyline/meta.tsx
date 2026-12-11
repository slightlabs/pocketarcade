import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'skyline',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Skyline',
  description: 'Build a city where every tower in a row or column has a different height. The numbers round the edge say how many towers you can see from there, since tall ones hide short ones. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square, then a number', keyboard: 'Arrows move, Space picks, 1–6 set the height' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#12263f" />
      <rect x="18" y="48" width="18" height="32" fill="#7dd3fc" />
      <rect x="40" y="32" width="18" height="48" fill="#fbbf24" />
      <rect x="62" y="14" width="18" height="66" fill="#fb7185" />
      <rect x="84" y="40" width="18" height="40" fill="#a3e635" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
