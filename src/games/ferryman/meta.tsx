import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ferryman',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Ferryman',
  description: 'Get everyone across the river in as few crossings as you can. Some can\'t be left together, some can\'t row, and the boat only holds so much. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap passengers to board, then Row', keyboard: 'Arrows choose, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#15803d" />
      <rect y="22" width="120" height="38" fill="#0ea5e9" />
      <path d="M36 40 H84 L76 54 H44 Z" fill="#92400e" />
      <circle cx="52" cy="33" r="8" fill="#fde68a" />
      <circle cx="69" cy="33" r="8" fill="#f8fafc" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
