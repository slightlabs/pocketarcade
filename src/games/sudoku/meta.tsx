import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sudoku',
  category: 'puzzle',
  daily: true,
  title: 'Sudoku',
  description: 'Fill the grid so every row, column and box has 1 to 9. A new puzzle every game.',
  width: 360,
  height: 590,
  controls: { touch: 'Tap a cell, then a number', keyboard: 'Arrows move, 1–9 fill, 0 or Backspace erase, Space toggles notes' },
  input: { track: true, noTap: true },
  variants: difficulty('40 clues to start', '32 clues', '26 clues'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
