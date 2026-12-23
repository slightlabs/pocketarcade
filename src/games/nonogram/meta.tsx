import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'nonogram',
  category: 'puzzle',
  long: true,
  daily: true,
  title: 'Nonogram',
  description: 'Use the number clues to work out which cells are filled and reveal the hidden picture. Fill in the Picture Book of twenty-four drawings, from a heart to a castle, each coloured in when you solve it, with stars for solving without hints. Or try the daily grid, or a quick random pattern. Every grid can be solved by logic alone.',
  width: 360,
  height: 560,
  controls: { touch: 'Tap or drag along a row or column to fill; switch to Cross to mark blanks', keyboard: 'Arrows move, Space uses the tool, 1 fills, 2 crosses, 3 hint' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Size',
    default: '8',
    choices: [
      { id: '5', label: '5×5', hint: 'A quick warm-up' },
      { id: '8', label: '8×8', hint: 'A proper puzzle' },
      { id: '10', label: '10×10', hint: 'A big pattern' },
    ],
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
