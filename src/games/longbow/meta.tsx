import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'longbow',
  category: 'sports',
  long: true,
  title: 'Longbow',
  description: 'An archery tournament career. Hold to draw, drag to aim, keep still to steady your breath, and let go at full draw. Read the wind from the flags and lead the moving targets. Eight events from the Village Fair to the Royal Final, four ends each against three rivals. Prize money buys a steadier bow, better arrows and longer breath. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Press and hold to draw, drag to aim, release to shoot',
    keyboard: 'Hold Space to draw, arrow keys aim, Q holds your breath, release Space to shoot',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Steadier bow, gentler rivals', 'A fair tournament', 'More sway, sharper rivals'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
