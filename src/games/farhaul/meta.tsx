import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'farhaul',
  category: 'sim',
  long: true,
  title: 'Farhaul',
  description: 'A space trading career: 120 days across ten star systems. Buy grain where it grows and sell it where it is wanted, chase shortages in the news, take delivery contracts, and deal with pirates, wrecks and patrols. Upgrade your hold, engine, cannons and shields, then retire on your net worth. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap the tabs, goods and buttons; tap a star on the map, then Jump',
    keyboard: 'Arrow keys move between buttons, Space presses',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More starting money, fewer pirates', 'A fair market', 'Thin margins, more pirates'),
  scoreLabel: 'credits',
  load: () => import('./index'),
};

export default meta;
