import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'measure-up',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Measure Up',
  description: 'Cut ribbon, pour juice, weigh apples and heat the water to exactly the amount asked, by reading the scale. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag the marker or tap + and −, then Done', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0e7490" />
      <rect x="10" y="44" width="100" height="24" rx="3" fill="#fde68a" />
      <path d="M18 44 v12 M28 44 v7 M38 44 v7 M48 44 v12 M58 44 v7 M68 44 v7 M78 44 v12 M88 44 v7 M98 44 v7" stroke="#78350f" strokeWidth="2.5" />
      <rect x="18" y="24" width="60" height="12" rx="2" fill="#ec4899" />
      <path d="M78 14 V44" stroke="#fff" strokeWidth="2.5" strokeDasharray="4 3" />
      <circle cx="92" cy="24" r="6" fill="none" stroke="#fff" strokeWidth="3" /><circle cx="104" cy="30" r="6" fill="none" stroke="#fff" strokeWidth="3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
