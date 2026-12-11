import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bun-bakery',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Bun Bakery',
  description: 'Pack the orders with crates of 100, trays of 10 and single buns. Add orders together, and open trays when you run short. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to add, tap the box to put back, then Serve', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#7c2d12" />
      <rect x="8" y="14" width="46" height="46" rx="4" fill="#854d0e" />
      <path d="M12 22 h38 M12 32 h38 M12 42 h38 M12 52 h38" stroke="#fbbf24" strokeWidth="6" strokeDasharray="5 3" />
      <rect x="62" y="18" width="50" height="11" rx="3" fill="#94a3b8" /><path d="M66 23.5 h42" stroke="#fbbf24" strokeWidth="6" strokeDasharray="5 3" />
      <rect x="62" y="34" width="50" height="11" rx="3" fill="#94a3b8" /><path d="M66 39.5 h42" stroke="#fbbf24" strokeWidth="6" strokeDasharray="5 3" />
      <ellipse cx="70" cy="60" rx="8" ry="6" fill="#fcd34d" /><ellipse cx="89" cy="60" rx="8" ry="6" fill="#fcd34d" /><ellipse cx="107" cy="60" rx="8" ry="6" fill="#fcd34d" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
