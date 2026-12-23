import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'convoy',
  category: 'strategy',
  long: true,
  title: 'Convoy',
  description: 'Merchants sail straight through raider waters, and every raider shows where it will strike. You have three escorts and one turn to push, block and shoot the danger away.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap an escort, a lit square to sail, then a ringed ship to act; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
