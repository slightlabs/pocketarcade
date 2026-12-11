import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'number-sorters',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Number Sorters',
  description: 'Odd or even? Big or small? In the times table? Sort numbers into hoops, and work out the secret rules. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a hoop', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#312e81" />
      <circle cx="45" cy="40" r="30" fill="#f472b6" fillOpacity="0.35" stroke="#f472b6" strokeWidth="5" />
      <circle cx="75" cy="40" r="30" fill="#38bdf8" fillOpacity="0.35" stroke="#38bdf8" strokeWidth="5" />
      <text x="30" y="47" fontSize="18" fontWeight="bold" textAnchor="middle" fill="#fff">5</text>
      <text x="60" y="47" fontSize="18" fontWeight="bold" textAnchor="middle" fill="#fde047">10</text>
      <text x="90" y="47" fontSize="18" fontWeight="bold" textAnchor="middle" fill="#fff">8</text>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
