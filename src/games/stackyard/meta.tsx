import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'stackyard',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Stackyard',
  description: 'The ship takes containers in order: 1, 2, 3. They are stacked in a muddle. Dig out the next one in as few lifts as you can. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a stack to lift, tap another to set down', keyboard: 'Arrows choose, Space lifts' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
