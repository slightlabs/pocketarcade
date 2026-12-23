import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pattern-sense',
  category: 'brain',
  also: ['iq'],
  title: 'Pattern Sense',
  description: 'IQ-style puzzles: find the next number or the missing piece. Learn the rule after each answer.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap one of the four answers', keyboard: '1–4 answer · arrows and Space also work' },
  input: { track: true, noTap: true },
  variants: difficulty('Starts with simple steps', 'Starts at level 2', 'Starts at level 4: primes, woven sequences'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
