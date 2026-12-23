import type { GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
