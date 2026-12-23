import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'wildbond',
  category: 'adventure',
  long: true,
  title: 'Wildbond',
  description: 'A creature-collecting adventure. Choose a first companion, then explore eight regions to battle and catch wild creatures with lanterns. Eighteen species across flame, tide, leaf, spark, stone and gale, each evolving at level 14. Turn-based battles turn on elements, stat boosts, burns and smart switching. Build a team of four, rest at camp, and beat every regional Warden to become champion. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap Fight, Bag, Team or Run, then a move or item; tap to read on',
    keyboard: 'Arrow keys move between buttons, Space chooses',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Wild creatures and Wardens two levels lower', 'A fair journey', 'Wild creatures and Wardens two levels higher'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
