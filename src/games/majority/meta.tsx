import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'majority',
  category: 'strategy',
  long: true,
  title: 'Majority',
  description: 'Run an election campaign on a tight budget. Rally in the close districts, court the voters who decide them, and take more than half of the seats, not just the most votes.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a district, then Rally or Canvass; tap a group to advertise; End the week', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
