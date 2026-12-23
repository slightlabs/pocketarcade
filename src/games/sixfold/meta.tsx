import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sixfold',
  category: 'iq',
  also: ['brain'],
  long: true,
  daily: true,
  title: 'Sixfold',
  description: 'A thinking test: twelve puzzles across reasoning, deduction, space, memory, planning and numbers, ending in a six-sided profile to beat next time. The daily six is the same for everyone.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap; each puzzle explains itself first', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'of 100',
  load: () => import('./index'),
};

export default meta;
