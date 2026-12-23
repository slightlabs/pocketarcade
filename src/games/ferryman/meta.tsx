import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ferryman',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Ferryman',
  description: 'Get everyone across the river in as few crossings as you can. Some can\'t be left together, some can\'t row, and the boat only holds so much. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap passengers to board, then Row', keyboard: 'Arrows choose, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
