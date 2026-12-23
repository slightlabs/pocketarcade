import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'firebreak',
  category: 'strategy',
  long: true,
  title: 'Firebreak',
  description: 'Hold back a wildfire that follows strict rules. See exactly what will catch next, read the wind, and spend a few points of work on breaks, water and planes before the houses burn.',
  width: 360,
  height: 640,
  controls: { touch: 'Pick Dig, Douse or Plane, then tap a square; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
