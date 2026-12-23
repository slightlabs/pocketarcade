import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dice-legion',
  category: 'strategy',
  long: true,
  title: 'Dice Legion',
  description: 'Conquer a hex country with handfuls of dice. Read the odds, pick your few attacks, join your lands together to earn more dice, and call them to where the next blow will fall.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap your land, then a neighbour to attack; Rally; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
