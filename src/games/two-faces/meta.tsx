import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'two-faces',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Two Faces',
  description: 'Some islanders always tell the truth and the rest always lie. Read what they say about each other and give everyone the right mask. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a mask to change it, then Check', keyboard: 'Arrows move, Space presses, 1–7 change a mask' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
