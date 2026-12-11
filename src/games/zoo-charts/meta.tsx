import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'zoo-charts',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Zoo Charts',
  description: 'Count the zoo animals, build the chart, and answer questions from tallies, pictograms and bar charts. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap + and −, or an answer', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#166534" />
      <rect x="14" y="8" width="94" height="64" rx="4" fill="#fff" />
      <path d="M14 24 H108 M14 40 H108 M14 56 H108" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="22" y="40" width="18" height="32" fill="#f472b6" /><rect x="52" y="16" width="18" height="56" fill="#60a5fa" /><rect x="82" y="48" width="18" height="24" fill="#fbbf24" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
