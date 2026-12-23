import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gridkeeper',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Gridkeeper',
  description: 'Keep a city lit, three hours at a time. Start slow coal before the rush, spend the lake on the evening peak, ride the wind and sun, and turn a profit without a blackout.',
  width: 360,
  height: 640,
  controls: { touch: 'Press − and + to set each plant, then Run', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
