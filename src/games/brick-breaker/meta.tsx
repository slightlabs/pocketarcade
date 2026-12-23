import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'brick-breaker',
  category: 'arcade',
  title: 'Brick Breaker',
  description: 'Bounce the ball and clear every brick through thirty levels in five worlds, from the night sky to a steel fortress. Tough bricks crack before they break, steel never does and bombs blow up their neighbours. Catch power-ups for a wide paddle, multi-ball, slow motion, a fireball that burns straight through, or an extra life, and earn a bonus life every fifth level.',
  width: 480,
  height: 640,
  controls: { touch: 'Drag to move · tap to launch', keyboard: '← → to move · Space to launch' },
  input: { track: true },
  stages: 30,
  variants: difficulty('5 lives, wider paddle, slower ball', '3 lives', '2 lives, narrow paddle, faster ball'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
