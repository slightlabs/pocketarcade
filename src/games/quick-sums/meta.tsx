import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'quick-sums',
  category: 'brain',
  also: ['maths'],
  title: 'Quick Sums',
  description: 'Sixty seconds of mental maths: times tables, mixed sums or fractions. Keep the streak going.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap the number pad (answers check themselves) or one of four answers', keyboard: 'Type the answer · Backspace fixes a digit · 1–4 for fractions' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Practice',
    default: 'mixed',
    choices: [
      { id: 'tables', label: 'Tables', hint: 'Times tables and their division facts' },
      { id: 'mixed', label: 'Mixed', hint: '+ − × ÷, harder as you go' },
      { id: 'fractions', label: 'Fractions', hint: 'Simplify, add and take parts of numbers' },
    ],
  },
  challenge: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
