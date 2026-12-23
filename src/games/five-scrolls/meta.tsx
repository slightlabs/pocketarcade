import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'five-scrolls',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'Five Scrolls',
  description: 'A quick duel on a small board where the moves change hands. Every scroll you use goes to your rival next, so think about what you are giving away.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a scroll, a piece, then a lit square', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
