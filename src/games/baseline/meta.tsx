import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'baseline',
  category: 'sports',
  long: true,
  title: 'Baseline',
  description: 'A tennis tour career. Your player runs to the ball; you time the swing as the ring closes, swipe sideways to aim, up for power and down for a drop shot. Serve with a toss and release. Eight tournaments on hard, clay, grass and indoor courts, three rounds each, against rivals who get faster and steadier. Win prize money, train speed, power, control and serve, and climb the world rankings. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Press and release to swing (or toss and serve); swipe while pressed to aim',
    keyboard: 'Hold and release Space to swing or serve; arrows aim (up power, down drop)',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Gentler rivals', 'A fair tour', 'Sharper rivals'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
