import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'stonewall',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'Stonewall',
  description: 'A race with walls. Step towards the far side or spend a turn building a wall to send your rival the long way round, across twelve boards of mazes, gates and scarce stone.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square to step; pick a wall, tap a crossing, tap again to build', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
