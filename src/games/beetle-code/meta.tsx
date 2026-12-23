import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'beetle-code',
  category: 'kids',
  also: ['puzzle', 'brain'],
  long: true,
  shares: true,
  title: 'Beetle Code',
  description: 'Learn to code with a hungry beetle. Snap blocks together to write a program, press Run and watch it walk to every leaf. Forty levels teach steps, loops, questions and making your own blocks, then build levels for your friends. For ages 7 and up.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap blocks to add them, tap your program to move the cursor, then Run',
    keyboard: '1–7 add blocks, Q and E move the cursor, Backspace deletes, arrows and Space press buttons',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
