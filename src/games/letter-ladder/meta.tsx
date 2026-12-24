import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'letter-ladder',
  category: 'words',
  daily: true,
  title: 'Letter Ladder',
  description: 'Turn one word into another, changing one letter at a time. Every step must be a real word.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap letters, then Enter; tap a rung to go back to it', keyboard: 'Type a word, Enter adds it, 0 goes back a rung, 1 for a hint' },
  input: { track: true, noTap: true, letters: true },
  variants: difficulty('Pars 2 to 4', 'Pars 3 to 5', 'Pars 4 to 6'),
  challenge: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
