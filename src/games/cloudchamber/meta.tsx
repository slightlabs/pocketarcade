import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cloudchamber',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Cloudchamber',
  description: 'Crystals are hidden in a sealed box of fog. Send in rays of light, see where they come out, and work out where the crystals must be. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap the edge to fire, tap cells to mark', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
