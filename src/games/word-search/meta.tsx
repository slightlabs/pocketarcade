import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'word-search',
  category: 'words',
  daily: true,
  title: 'Word Search',
  description: 'Find the hidden words on a theme. Drag across the letters to circle them.',
  width: 360,
  height: 600,
  controls: { touch: 'Drag across a word, or tap its first and last letters', keyboard: 'Arrows move, Space marks the start and end, 0 for a hint' },
  input: { track: true, noTap: true },
  variants: difficulty('8×8, across and down', '10×10, with diagonals', '11×11, any direction'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
