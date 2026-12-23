import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'shardbound',
  category: 'adventure',
  also: ['puzzle'],
  long: true,
  title: 'Shardbound',
  description: 'A match-three adventure: swap gems to strike, guard, heal and charge a fiery Blaze through twenty-four battles and three bosses. Level up, visit the merchant and slay the Ember Dragon. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag a gem onto a neighbour, or tap two neighbours, to swap; tap Blaze when it glows',
    keyboard: 'Arrows move, Space picks a gem then an arrow swaps it, E casts Blaze',
  },
  input: { track: true, noTap: true },
  stages: 3,
  variants: difficulty('Weaker monsters', 'The full quest', 'Tougher monsters'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
