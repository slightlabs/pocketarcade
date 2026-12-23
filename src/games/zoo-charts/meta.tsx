import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'zoo-charts',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Zoo Charts',
  description: 'Count the zoo animals, build the chart, and answer questions from tallies, pictograms and bar charts. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap + and −, or an answer', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
