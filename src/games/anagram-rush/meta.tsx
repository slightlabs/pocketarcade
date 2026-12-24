import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'anagram-rush',
  category: 'words',
  daily: true,
  title: 'Anagram Rush',
  description: 'Make as many words as you can from six letters. Find a six-letter word to reach the next round.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap letters, then Enter; Mix shuffles them', keyboard: 'Type a word, Enter or Space to score it, Backspace erases, 0 mixes, 1 next round' },
  input: { track: true, noTap: true, letters: true },
  variants: difficulty('2:30 a round', '2:00 a round', '1:30 a round'),
  challenge: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
