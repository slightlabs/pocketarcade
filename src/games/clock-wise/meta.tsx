import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'clock-wise',
  category: 'brain',
  long: true,
  also: ['kids', 'maths'],
  title: 'Clock Wise',
  description: 'Learn to tell the time: read the clock, pick the time, and see how each hand gives it away. Spend A Day Out through twelve moments from wake-up to bedtime, reading clocks and setting them by dragging the hands, with stars for each moment, or take the classic quiz.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap one of the four times', keyboard: '1–4 answer · arrows and Space also work' },
  input: { track: true, noTap: true },
  variants: difficulty('O’clock, half past, then quarters', 'Quarters and five minutes; later, time after', 'Any minute, and time after'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
