import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cagework',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Cagework',
  description: 'Fill the grid with numbers so no row or column repeats, and each cage makes its target with the sign shown: plus, minus, times or divide. Thirty levels, some with hidden signs, and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square, then a number', keyboard: 'Arrows move, Space picks, 1–6 fill in' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
