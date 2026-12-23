import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'number-sorters',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Number Sorters',
  description: 'Odd or even? Big or small? In the times table? Sort numbers into hoops, and work out the secret rules. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a hoop', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
