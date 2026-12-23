import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'measure-up',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Measure Up',
  description: 'Cut ribbon, pour juice, weigh apples and heat the water to exactly the amount asked, by reading the scale. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag the marker or tap + and −, then Done', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
