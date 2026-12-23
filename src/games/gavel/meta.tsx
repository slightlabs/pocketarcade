import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gavel',
  category: 'strategy',
  long: true,
  title: 'Gavel',
  description: 'An auction room full of rivals with habits you can learn. Build sets that grow in value, read who is bluffing, seal your bids, and stop one step before a lot costs too much.',
  width: 360,
  height: 640,
  controls: { touch: 'Press Bid to raise or Pass to drop out; set an amount and Seal it', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
