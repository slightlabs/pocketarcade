import { svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0b1f1a" />
      <circle cx="30" cy="30" r="8" fill="#fde047" />
      <circle cx="74" cy="22" r="5" fill="#4b5b3a" />
      <circle cx="92" cy="54" r="8" fill="#fde047" />
      <circle cx="52" cy="58" r="5" fill="#4b5b3a" />
      <path d="M0 80 q20 -30 34 0 z M84 80 q16 -26 36 -6 v6 z" fill="#14532d" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
