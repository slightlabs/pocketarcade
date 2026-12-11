import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gridlock',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Gridlock',
  description: 'Slide cars and lorries along their lanes to let the red van out of a packed yard, in as few moves as you can. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag a car along its lane', keyboard: 'Arrows choose a car, Space picks it up, arrows slide it' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#374151" />
      <rect x="14" y="30" width="40" height="20" fill="#ef4444" />
      <rect x="62" y="8" width="20" height="60" fill="#3b82f6" />
      <rect x="14" y="56" width="40" height="18" fill="#eab308" />
      <rect x="14" y="6" width="20" height="20" fill="#22c55e" />
      <path d="M94 40 h14 m-6 -6 l6 6 -6 6" stroke="#4ade80" strokeWidth="4" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
