import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'echo-grid',
  category: 'brain',
  long: true,
  title: 'Echo Grid',
  description: 'Watch a path light up, then tap it back from memory. One step longer every round. Chart the stars through fifteen Star Charts with backwards rounds, mirror rounds and red decoy flashes to ignore, earning stars for few slips, or play Classic to see how far you go.',
  width: 400,
  height: 640,
  controls: { touch: 'Watch, then tap the squares in the same order', keyboard: 'Arrows move · Space taps a square' },
  input: { track: true, noTap: true },
  variants: difficulty('3×3 grid, slower paths', '4×4 grid', 'Faster, and every third round backwards'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
