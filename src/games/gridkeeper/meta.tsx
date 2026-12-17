import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gridkeeper',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Gridkeeper',
  description: 'Keep a city lit, three hours at a time. Start slow coal before the rush, spend the lake on the evening peak, ride the wind and sun, and turn a profit without a blackout.',
  width: 360,
  height: 640,
  controls: { touch: 'Press − and + to set each plant, then Run', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0d1120" />
      <g fill="#5eead4"><path d="M8 60h12v14H8zM24 54h12v20H24zM40 58h12v16H40zM56 50h12v24H56zM72 56h12v18H72zM88 48h12v26H88zM104 58h10v16h-10z" /></g>
      <g fill="#fde047"><path d="M24 46h12v8H24zM40 38h12v20H40zM56 34h12v16H56zM72 46h12v10H72z" /></g>
      <path d="M14 50L30 48 46 30 62 28 78 24 94 10 109 26" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 4L12 22h8l-4 14 14-20h-8l4-12z" fill="#fde047" stroke="#a16207" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
