import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lucky-wells',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Lucky Wells',
  description: 'Some wells give up a coin more often than others, and you only have so many buckets. Try them all, or stick with the best so far? Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a well to lower a bucket', keyboard: 'Arrows choose, Space lowers' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
