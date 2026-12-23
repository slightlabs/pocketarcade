import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'field-day',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Field Day',
  description: 'Fence a farm into fields, each just as big as its sign says. Times tables you can see and draw. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag a field round each sign', keyboard: 'Arrows move, Space marks two corners' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
