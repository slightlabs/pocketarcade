import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'alibi',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Alibi',
  description: 'The diamond is gone. Read what everyone saw, work out who was where, when and with what, then name the thief. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square, tap what goes there, pick a thief, then Accuse', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
