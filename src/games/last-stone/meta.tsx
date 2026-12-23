import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'last-stone',
  category: 'iq',
  also: ['strategy'],
  long: true,
  title: 'Last Stone',
  description: 'Take turns taking stones; whoever takes the last one wins. The computer never slips, but you always start in a position you can win. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap stones to choose how many, then Take', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
