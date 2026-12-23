import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'spot-difference',
  category: 'kids',
  long: true,
  title: 'Spot the Difference',
  description: 'Two pictures, a few changes. Tap everything that is different in the bottom picture. Take the Picture Walk through twelve scenes, from a meadow and a beach to a night sky and snowy hills, where things also move and turn upside down. Earn stars for speed and few slips, or play a quick game.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap a difference in either picture', keyboard: 'Arrows step through objects, Space picks, 1 hint' },
  input: { track: true, noTap: true },
  variants: difficulty('3 differences', '5 differences', '7 differences'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
