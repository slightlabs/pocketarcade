import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'nine-stones',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'Nine Stones',
  description: 'Learn the game of Go a step at a time. Start by capturing a single stone, work up to surrounding territory, and finish on a nine by nine board against a computer that reads ahead.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a crossing to place a stone; Pass and Undo', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
