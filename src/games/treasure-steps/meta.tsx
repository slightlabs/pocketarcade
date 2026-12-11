import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'treasure-steps',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Treasure Steps',
  description: 'Find the pirate treasure! Read the map numbers, count the squares, and write the steps and turns to walk there. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap squares and steps, then Go', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0f766e" />
      <rect x="22" y="8" width="76" height="64" rx="5" fill="#fde68a" />
      <path d="M22 29 H98 M22 50 H98 M47 8 V72 M73 8 V72" stroke="#d97706" strokeWidth="1.5" />
      <path d="M34 61 H60 V39 H86 V24" stroke="#b45309" strokeWidth="4" strokeDasharray="6 4" fill="none" />
      <circle cx="34" cy="61" r="6" fill="#dc2626" />
      <path d="M79 11 l13 14 M92 11 l-13 14" stroke="#dc2626" strokeWidth="5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
