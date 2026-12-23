import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'wildmoor',
  category: 'sim',
  long: true,
  title: 'Wildmoor',
  description: 'Run a wildlife sanctuary for three years. Lay paths, build meadow, savanna, arctic and jungle habitats, adopt twelve kinds of animals, and keep visitors fed, rested and delighted to meet each year’s goals. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a tool below and tap or drag on the map; tap a habitat to adopt animals',
    keyboard: 'Arrow keys move the cursor, Space builds, Q and E switch tools',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More money, more visitors', 'The standard sanctuary', 'Tighter budget, fewer visitors'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
