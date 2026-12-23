import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'kakuro',
  category: 'puzzle',
  title: 'Kakuro',
  description: 'A crossword of numbers: fill each run with different digits 1–9 that add up to its clue.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap a white cell, then a number; ⌫ clears', keyboard: 'Arrows move, 1–9 fill, 0 or Backspace clears, Space for a hint' },
  input: { track: true, noTap: true },
  variants: difficulty('A 5×5 grid', 'A 7×7 grid', 'An 8×8 grid'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
