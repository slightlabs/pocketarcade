import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cagework',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Cagework',
  description: 'Fill the grid with numbers so no row or column repeats, and each cage makes its target with the sign shown: plus, minus, times or divide. Thirty levels, some with hidden signs, and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square, then a number', keyboard: 'Arrows move, Space picks, 1–6 fill in' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#2b1840" />
      <path d="M30 10 H90 V70 H30 Z M60 10 V40 H90 M30 40 H60 V70" fill="#f5d0fe" stroke="#701a75" strokeWidth="4" />
      <path d="M40 25 h10 m-5 -5 v10 M70 25 h10 M41 51 l8 8 m0 -8 l-8 8" stroke="#701a75" strokeWidth="3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
