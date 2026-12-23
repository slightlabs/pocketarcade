import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fair-shares',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Fair Shares',
  description: 'Share the treats so that every friend gets the same, and give the dog what is left over. Dividing you can see. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to give treats, then Done', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
