import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sunhollow',
  category: 'strategy',
  long: true,
  title: 'Sunhollow',
  description: 'Grow a wood while the sun walks round it. Every tree in the light earns more, every tall tree shades its neighbours, and you and a rival are planting in the same clearing.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a space, then Plant, Grow or Fell; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4d7233" />
      <circle cx="14" cy="14" r="9" fill="#fde047" />
      <path d="M40 58l56 16 4-14-50-14zM84 36l34 10v-14l-28-6z" fill="#1f2a14" opacity=".5" />
      <path d="M43 50h6v14h-6zM80 34h5v10h-5z" fill="#78350f" />
      <circle cx="46" cy="38" r="16" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2" />
      <path d="M82 10l13 26H69z" fill="#fb923c" stroke="#7c2d12" strokeWidth="2" />
      <circle cx="100" cy="62" r="5" fill="#e0f2fe" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
