import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lumen-ward',
  category: 'strategy',
  long: true,
  title: 'Lumen Ward',
  description: 'Build towers that shape the maze, and keep the shadows from your lantern for twenty waves.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a tower, then tap the board to build. Tap a tower to upgrade or sell it',
    keyboard: 'Arrows move, 1–4 build, 5 upgrades, 0 sells, Space starts the wave or changes speed',
  },
  input: { track: true, noTap: true },
  stages: 20,
  variants: difficulty('More lives and gold', 'A fair fight', 'Tough shadows, fewer lives'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
