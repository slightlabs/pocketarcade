import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bubble-bonds',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Bubble Bonds',
  description: 'Pop the bubbles that go together: pairs that make 10, 20 and 100, then threes, differences and times tables. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap bubbles', keyboard: 'Arrows move, Space pops' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1e40af" />
      <circle cx="28" cy="50" r="20" fill="#f472b6" /><circle cx="92" cy="50" r="20" fill="#34d399" /><circle cx="60" cy="24" r="17" fill="#fbbf24" />
      <text x="28" y="58" fontSize="22" fontWeight="bold" textAnchor="middle" fill="#0f172a">6</text>
      <text x="92" y="58" fontSize="22" fontWeight="bold" textAnchor="middle" fill="#0f172a">4</text>
      <text x="60" y="30" fontSize="18" fontWeight="bold" textAnchor="middle" fill="#0f172a">10</text>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
