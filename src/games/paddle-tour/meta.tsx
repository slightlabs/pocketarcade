import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'paddle-tour',
  category: 'arcade',
  title: 'Paddle Tour',
  description: 'A paddle-and-ball tour against eight rivals, one per set: a wide-paddled rookie, a wall, a speedster, a professor of spin and finally the Champion. Move your paddle as you hit to curve the ball, and string five returns together to charge a smash. Lose a set and the tour is over.',
  width: 480,
  height: 640,
  controls: { touch: 'Drag to move your paddle', keyboard: '← → or A D to move' },
  input: { track: true },
  stages: 8,
  variants: difficulty('A forgiving opponent', 'The CPU sharpens each set', 'A sharp CPU from the first serve'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
