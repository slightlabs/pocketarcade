import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'treasure-steps',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Treasure Steps',
  description: 'Find the pirate treasure! Read the map numbers, count the squares, and write the steps and turns to walk there. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap squares and steps, then Go', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
