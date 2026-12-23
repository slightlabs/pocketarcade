import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'blockwright',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Blockwright',
  description: 'Stack blocks so your model throws the shadows on the walls, with as few blocks as you can. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square on the plan to raise its tower', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
