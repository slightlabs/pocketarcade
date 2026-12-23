import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cubefold',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Cubefold',
  description: 'Some faces of a paper cube are missing. Put each symbol on the flat net, the right way up, so that it folds into the cube shown. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a blank square, tap a symbol, then Turn it', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
