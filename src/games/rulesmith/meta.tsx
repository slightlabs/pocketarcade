import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'rulesmith',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Rulesmith',
  description: 'A secret rule lights the lamp. Build figures to test your ideas, work out the rule, then sort six new figures to prove it. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to change the figure, then Test', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
