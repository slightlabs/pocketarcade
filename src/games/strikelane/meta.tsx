import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'strikelane',
  category: 'sports',
  long: true,
  title: 'Strikelane',
  description: 'A bowling league career. Drag the ball to choose your spot, then swipe up to bowl: swipe faster for pace and flick sideways at the end to hook. The ball skids through the oil and curves on the dry boards, and the pins tumble into each other. Six neon alleys with different oil patterns, three rounds of ten-frame games against rivals, and a pro shop for power, hook and accuracy. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag the ball to set your spot; swipe up to bowl, flick sideways at the end to hook',
    keyboard: 'Left/right set your spot, up/down hook, Q/E aim, hold and release Space to bowl',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Gentler rivals', 'A fair league', 'Sharper rivals'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
