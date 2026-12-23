import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'unravel',
  category: 'words',
  also: ['puzzle'],
  daily: true,
  long: true,
  title: 'Unravel',
  description: 'A word puzzle you take apart. Trace hidden words on a theme through a knitted grid; each one comes undone and the letters above it drop. Use every last letter to win. Sixty levels and a new puzzle every day, in English or Spanish.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag through touching letters to spell a word',
    keyboard: 'Type a word and press Enter; 1 hint, 2 undo, 3 restart, 0 map',
  },
  input: { track: true, noTap: true, letters: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
