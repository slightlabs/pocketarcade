import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'spider',
  category: 'cards',
  title: 'Spider',
  description: 'Two-deck patience: build King-to-Ace runs of one suit in ten columns to clear them all.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card or run to move it, or drag it; tap the stock to deal ten', keyboard: 'Arrows pick a column, Space moves, Down deals, Up undoes' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Suits',
    default: '1',
    choices: [
      { id: '1', label: '1 suit', hint: 'All spades: the gentle way in' },
      { id: '2', label: '2 suits', hint: 'Spades and hearts' },
      { id: '4', label: '4 suits', hint: 'The real challenge' },
    ],
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
