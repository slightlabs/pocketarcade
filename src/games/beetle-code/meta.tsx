import { svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect width="120" height="80" fill="#14532d" />
      <path d="M10 30H60V14H110" stroke="#a3e635" strokeWidth="15" fill="none" />
      <ellipse cx="26" cy="30" rx="8" ry="6" fill="#dc2626" />
      <circle cx="34" cy="30" r="3" fill="#111827" />
      <path d="M98 18C98 10 104 9 108 9C108 17 104 20 98 18Z" fill="#15803d" />
      <rect x="8" y="52" width="18" height="18" rx="4" fill="#2563eb" />
      <path d="M17 56l5 8H12z" fill="#fff" />
      <rect x="30" y="52" width="60" height="18" rx="4" fill="#f59e0b" />
      <text x="39" y="66" fontSize="13" fontWeight="bold" textAnchor="middle" fill="#fff">↻</text>
      <rect x="48" y="54" width="14" height="14" rx="3" fill="#2563eb" />
      <rect x="66" y="54" width="14" height="14" rx="3" fill="#7c3aed" />
      <rect x="94" y="52" width="18" height="18" rx="4" fill="#16a34a" />
      <path d="M100 56v10l8-5z" fill="#fff" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
