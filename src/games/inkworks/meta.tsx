import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'inkworks',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Inkworks',
  description: 'Stamp after stamp goes through your machines. Put them in the right order, so that every picture going in comes out as shown. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap machines to line them up, then Run', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
