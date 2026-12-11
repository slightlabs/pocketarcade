import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pizza-parts',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Pizza Parts',
  description: 'Cut the pizza and cover the fraction on the order. Halves, quarters, thirds and more, then equal fractions and adding. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap slices to top them, then Serve', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#9a3412" />
      <circle cx="60" cy="40" r="33" fill="#b45309" />
      <circle cx="60" cy="40" r="29" fill="#fde68a" />
      <path d="M60 40 V11 A29 29 0 0 1 60 69 Z" fill="#fb923c" />
      <path d="M60 11 V69 M31 40 H89" stroke="#b45309" strokeWidth="3" />
      <circle cx="72" cy="28" r="4" fill="#dc2626" /><circle cx="74" cy="52" r="4" fill="#dc2626" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
