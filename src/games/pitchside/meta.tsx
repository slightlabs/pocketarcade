import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pitchside',
  category: 'sports',
  long: true,
  title: 'Pitchside',
  description: 'A five-a-side football season: fourteen live matches against seven rival clubs. Dribble, pass, tackle and shoot, then train your squad between matchdays and climb the league table. Saves between matches.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere on the pitch to run; Pass (or Tackle) and Shoot buttons below',
    keyboard: 'Arrow keys run, Space passes or tackles, E shoots',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Gentler rivals', 'A fair league', 'Stronger, pushier rivals'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
