import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lantern-noodles',
  category: 'sim',
  long: true,
  title: 'Lantern Noodles',
  description: 'Run a night-market noodle stall for 24 nights. Boil noodles, ladle miso, clear or spicy broth, add toppings, steam dumplings and pour tea, then serve each customer before their patience runs out. Upgrade the stall between nights. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap pots, broths and toppings to cook; tap a bowl, then a customer, to serve',
    keyboard: 'Arrow keys move between stations, Space taps',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Patient customers, smaller goals', 'The full season', 'Hurried customers, bigger goals'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
