import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pizza-parts',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Pizza Parts',
  description: 'Cut the pizza and cover the fraction on the order. Halves, quarters, thirds and more, then equal fractions and adding. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap slices to top them, then Serve', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
