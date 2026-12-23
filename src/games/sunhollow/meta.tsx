import type { GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
