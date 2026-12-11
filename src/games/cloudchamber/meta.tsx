import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cloudchamber',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Cloudchamber',
  description: 'Crystals are hidden in a sealed box of fog. Send in rays of light, see where they come out, and work out where the crystals must be. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap the edge to fire, tap cells to mark', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#211d4f" />
      <rect x="34" y="12" width="56" height="56" rx="6" fill="#4f4a8c" />
      <path d="M8 26 H52 V76" stroke="#facc15" strokeWidth="4" fill="none" />
      <path d="M72 34 l10 10 -10 14 -10 -14 z" fill="#7dd3fc" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
