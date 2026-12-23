import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'deep-signal',
  category: 'strategy',
  long: true,
  title: 'Deep Signal',
  description: 'Hunt submarines you never see. Each sonar answer, near, far or nothing, rules out part of the sea; cross the answers of two ships to corner the target before it slips away or shoots.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a ship, a square to sail, then Listen or Charge; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
