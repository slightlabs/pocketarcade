import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'blackjack',
  category: 'cards',
  title: 'Blackjack',
  description: 'Beat the dealer to 21 without going over. Start with 100 chips and see what you have left; a hint teaches basic strategy.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap chips to bet, then Deal; Hit, Stand, Double or Split', keyboard: 'Arrows and Space pick; 1 hit, 2 stand, 3 double, 4 split, Up hint' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Session',
    default: '10',
    choices: [
      { id: '10', label: '10 hands', hint: 'A quick visit' },
      { id: '25', label: '25 hands', hint: 'A longer night' },
    ],
  },
  scoreLabel: 'chips',
  load: () => import('./index'),
};

export default meta;
