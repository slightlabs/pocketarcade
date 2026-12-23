import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ballpark',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Ballpark',
  description: 'How many, how long, how much? Judge by eye and set a range you are sure of. Narrow is worth more, but wrong is worth nothing. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag the two ends of the range, then Lock in', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
