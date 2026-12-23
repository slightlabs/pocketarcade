import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'daily-five',
  category: 'words',
  daily: true,
  title: 'Daily Five',
  description: 'Find the hidden five-letter word in six guesses. Every guess shows which letters are right.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap the letters, then Enter', keyboard: 'Type a word, Enter or Space to guess, Backspace erases' },
  input: { track: true, noTap: true, letters: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
