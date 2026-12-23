import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'switchback',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Switchback',
  description: 'Send each wagon down the right track. Nobody tells you the rule, and it changes without warning: notice, drop the old one and find the new one. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a track', keyboard: 'Arrows choose, Space sends' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
