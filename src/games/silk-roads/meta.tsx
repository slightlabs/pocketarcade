import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'silk-roads',
  category: 'strategy',
  long: true,
  title: 'Silk Roads',
  description: 'Join far-off market towns with roads of your own before rival houses cut you off. Choose when to save, when to grab the mountain pass, and which contracts you can still finish.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a road’s number, then Claim; or Trade for coins; tap a contract to see its route', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
