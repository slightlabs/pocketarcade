import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'guest-list',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Guest List',
  description: 'Meet the guests at the door, then greet each one by name at the party and bring them what they asked for. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap the right name, then the right treat', keyboard: 'Arrows choose, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
