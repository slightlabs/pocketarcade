import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'frog-hop',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Frog Hop',
  description: 'Help the frog catch the fly! Hop along a number line in ones, tens and hundreds, and dodge the crocodiles. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a hop', keyboard: 'Arrows choose, Space hops' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
