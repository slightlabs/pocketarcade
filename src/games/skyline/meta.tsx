import type { GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
