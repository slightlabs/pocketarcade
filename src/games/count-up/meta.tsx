import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'count-up',
  category: 'kids',
  long: true,
  also: ['brain', 'maths'],
  title: 'Count Up',
  description: 'Count the shapes in the picture and tap the right number. Walk the Counting Trail through twelve stages that add quick looks, adding up, "how many more" and making ten, with stars to collect, or play ten quick rounds.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap the number that matches', keyboard: 'Type the number, or arrows and Space' },
  input: { track: true, noTap: true },
  variants: difficulty('Up to 5, nothing else to confuse', 'Up to 10, with other shapes', 'Up to 15, any colour counts'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
