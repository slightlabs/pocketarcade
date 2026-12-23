import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'siegecraft',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Siegecraft',
  description: 'Plan a siege day by day. Feed the camp, build rams and slings, dig under the walls, guard against raids, and decide when to storm, all before the relief army comes over the hill.',
  width: 360,
  height: 640,
  controls: { touch: 'Press − and + to set men to work, build, aim, then Next day or Storm', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
