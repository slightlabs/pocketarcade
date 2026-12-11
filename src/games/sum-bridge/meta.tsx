import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sum-bridge',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Sum Bridge',
  description: 'Mend the bridge with number planks so that every sum is true, across and down. Adding, taking away, times and dividing. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a plank, then a gap', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0369a1" />
      <rect x="4" y="28" width="28" height="26" rx="5" fill="#fffbeb" /><rect x="46" y="28" width="28" height="26" rx="5" fill="#fbbf24" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" /><rect x="88" y="28" width="28" height="26" rx="5" fill="#fffbeb" />
      <text x="18" y="48" fontSize="19" fontWeight="bold" textAnchor="middle" fill="#451a03">3</text><text x="60" y="48" fontSize="19" fontWeight="bold" textAnchor="middle" fill="#451a03">?</text><text x="102" y="48" fontSize="19" fontWeight="bold" textAnchor="middle" fill="#451a03">8</text>
      <path d="M39 35 v12 M33 41 h12 M76 38 h11 M76 45 h11" stroke="#fff" strokeWidth="3" />
      <path d="M0 64 H120" stroke="#b45309" strokeWidth="5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
