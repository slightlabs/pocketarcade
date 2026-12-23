import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'floodgate',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Floodgate',
  description: 'Run the dams on a river through a wet season. Watch the forecast, let water out in time to make room for storms, never more than the towns can take, and still save enough for summer.',
  width: 360,
  height: 640,
  controls: { touch: 'Press − and + to set each gate, then Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
