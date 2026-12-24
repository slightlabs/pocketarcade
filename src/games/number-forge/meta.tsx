import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'number-forge',
  category: 'brain',
  also: ['iq'],
  daily: true,
  title: 'Number Forge',
  description: 'Combine six numbers with + − × ÷ to hit the target. Five rounds, or a daily set.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap a number, an operation, then another number', keyboard: '1–6 pick numbers · arrows and Space for everything else · 0 undoes' },
  input: { track: true, noTap: true },
  variants: difficulty('Small numbers, targets up to 60', 'Targets 101–500 with big numbers', 'Targets up to 999, one big number'),
  challenge: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
