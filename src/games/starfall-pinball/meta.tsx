import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'starfall-pinball',
  category: 'arcade',
  title: 'Starfall Pinball',
  description: 'A neon space pinball table with pop bumpers, slingshots, drop targets, rollover lanes, a score multiplier, multiball and jackpots. Three balls, extra balls to earn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold and release to launch; tap the left or right half for each flipper',
    keyboard: 'Left/Right flippers, Space or Down to launch',
  },
  input: { track: true, multitouch: true, noTap: true },
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
