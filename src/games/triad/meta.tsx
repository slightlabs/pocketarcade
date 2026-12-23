import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'triad',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Triad',
  description: 'Three cards make a triad when each feature is all the same or all different. Find every triad on the table, or make the missing card. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap three cards', keyboard: 'Arrows move, Space picks' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
