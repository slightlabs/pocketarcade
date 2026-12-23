import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'snake',
  category: 'arcade',
  long: true,
  title: 'Snake',
  description: 'Eat, grow, and don’t bite your own tail. Play Classic for an endless high score, or the Journey through twenty walled gardens, each with an apple goal and a par time for three stars. Quick eats build a combo, golden apples score big and berries slow time down. Journey progress saves as you go.',
  width: 480,
  height: 480,
  controls: { touch: 'Swipe or use the arrow pad; tap to pick a mode', keyboard: 'Arrow keys or WASD; Space picks' },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  variants: difficulty('Slower, and the edges wrap around', 'Speeds up as you grow', 'Fast from the first move'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
