import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'solitaire',
  category: 'cards',
  title: 'Solitaire',
  description: 'The classic card game. Build the four suits from Ace to King.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card to move it, or drag it. Tap the deck to draw', keyboard: '← → pick a pile, Space moves it, ↓ draws, ↑ undoes' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Draw',
    choices: [
      { id: '1', label: 'Draw 1', hint: 'Turn one card at a time' },
      { id: '3', label: 'Draw 3', hint: 'Turn three at a time: the classic challenge' },
    ],
    default: '1',
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
