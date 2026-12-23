import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'word-fit',
  category: 'words',
  daily: true,
  title: 'Word Fit',
  description: 'A crossword with no clues: fit every listed word into the grid so all the crossings agree.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap a space, then a word; tap a filled space again to clear it', keyboard: 'Arrows move, Space picks a space, then arrows and Space pick a word, 0 clears' },
  input: { track: true, noTap: true },
  variants: difficulty('6 words', '9 words', '12 words'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
