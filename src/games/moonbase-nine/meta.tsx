import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'moonbase-nine',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Moonbase Nine',
  description: 'Settle a patch of the Moon with one building a day. Balance power, ice, food and crew, use the ground you are given, and reach your goals between dust storms and meteors.',
  width: 360,
  height: 640,
  controls: { touch: 'Pick a building and tap the ground; tap a building to switch it off; Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
