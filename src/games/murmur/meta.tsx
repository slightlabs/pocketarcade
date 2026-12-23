import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'murmur',
  category: 'arcade',
  long: true,
  title: 'Murmur',
  description: 'Lead a starling flock north on its twelve-leg migration. Every bird flocks with its neighbours and follows your finger, so the whole cloud swirls and stretches as one. Stay tight: hawks pick off stragglers, but a hawk that dives into a dense swirl gets confused and gives up. Thread the flock through gaps in tree lines and pylons, dodge lightning in storm fronts, and sweep past lone starlings to gather them in. Your flock carries over from leg to leg, all the way home to the roost. Saves after every leg.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag to lead the flock',
    keyboard: 'Arrows move the lead point',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Fewer hawks, wider gaps', 'A real migration', 'Hawks and tight gaps'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
