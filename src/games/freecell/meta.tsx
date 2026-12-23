import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'freecell',
  category: 'cards',
  title: 'FreeCell',
  description: 'Every card face up: use the free cells to sort all four suits home, Ace to King. Almost every deal can be won.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card or run to move it, or drag it', keyboard: 'Arrows pick a cell or column, Space moves, Down to a free cell, Up undoes' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Free cells',
    default: '4',
    choices: [
      { id: '4', label: '4 cells', hint: 'Classic' },
      { id: '3', label: '3 cells', hint: 'Harder' },
      { id: '2', label: '2 cells', hint: 'For experts' },
    ],
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
