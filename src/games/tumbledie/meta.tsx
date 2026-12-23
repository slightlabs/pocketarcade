import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tumbledie',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Tumbledie',
  description: 'Roll a die over the board so that the right number lands face up on each goal. Plan the turns before you make them. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square next to the die', keyboard: 'Arrows roll' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
