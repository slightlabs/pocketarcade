import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bun-bakery',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Bun Bakery',
  description: 'Pack the orders with crates of 100, trays of 10 and single buns. Add orders together, and open trays when you run short. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to add, tap the box to put back, then Serve', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
