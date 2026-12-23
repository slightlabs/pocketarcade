import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'mirror-garden',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Mirror Garden',
  description: 'Plant the other half of the garden so that both sides match across the mirror. Upright, flat and slanted mirrors. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to plant, then Done', keyboard: 'Arrows move, Space plants' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
