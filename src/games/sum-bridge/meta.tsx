import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sum-bridge',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Sum Bridge',
  description: 'Mend the bridge with number planks so that every sum is true, across and down. Adding, taking away, times and dividing. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a plank, then a gap', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
