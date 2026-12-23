import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'memory-match',
  category: 'kids',
  long: true,
  title: 'Memory Match',
  description: 'Turn over two cards at a time and remember where the shapes are to find every pair. Follow the Sticker Trail through fifteen boards: later ones hide twins (the same shape in two colours) and swap two cards whenever you miss. Earn up to three stars a board for few turns, or play a quick game at your chosen size.',
  width: 360,
  height: 560,
  controls: { touch: 'Tap a card to turn it over', keyboard: 'Arrows move, Space turns a card' },
  input: { track: true, noTap: true },
  variants: difficulty('6 pairs', '8 pairs', '10 pairs'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
