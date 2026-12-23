import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'balance-bench',
  category: 'brain',
  also: ['iq'],
  title: 'Balance Bench',
  description: 'Algebra with pictures: read the balanced scales and work out what each shape weighs.',
  width: 400,
  height: 700,
  controls: { touch: 'Tap a shape below the scales, tap its weight, then Check', keyboard: '← → pick a shape · 1–9 its weight · Space checks' },
  input: { track: true, noTap: true },
  variants: difficulty('Two or three shapes, a clear place to start', 'Three shapes; later, shapes on both sides', 'Up to four shapes; compare scales to crack them'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
