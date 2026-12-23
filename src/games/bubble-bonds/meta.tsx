import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bubble-bonds',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Bubble Bonds',
  description: 'Pop the bubbles that go together: pairs that make 10, 20 and 100, then threes, differences and times tables. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap bubbles', keyboard: 'Arrows move, Space pops' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
