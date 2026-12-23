import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'firefly-watch',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Firefly Watch',
  description: 'A few fireflies flash, then they all look alike and drift about. Keep your eye on the ones that flashed and net them when they settle. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Watch, then tap the fireflies that flashed', keyboard: 'Arrows choose, Space nets' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
