import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'order-up',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Order Up',
  description: 'A memory workout at a noodle counter: serve each customer what they asked for a few customers ago, while the next one orders. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap the dish they ordered', keyboard: '1–6 dishes, 7–9 drinks, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#2a0f17" />
      <path d="M30 40 H90 A30 30 0 0 1 30 40 Z" fill="#ef4444" />
      <path d="M36 36 q6 -8 12 0 t12 0 t12 0 t12 0" stroke="#fde68a" strokeWidth="5" fill="none" />
      <path d="M78 8 L58 36 M86 10 L66 36" stroke="#b45309" strokeWidth="3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
