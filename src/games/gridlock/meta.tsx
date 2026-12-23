import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gridlock',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Gridlock',
  description: 'Slide cars and lorries along their lanes to let the red van out of a packed yard, in as few moves as you can. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag a car along its lane', keyboard: 'Arrows choose a car, Space picks it up, arrows slide it' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
